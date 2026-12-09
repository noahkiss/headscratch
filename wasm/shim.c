/*
 * shim.c: a thin C API over one upstream game's `game` struct, for
 * WebAssembly. Headscratch draws boards in TypeScript, so this skips the
 * midend and its drawing: it exposes params, generation, validation,
 * moves, solving and status.
 *
 * Every returned char * is heap memory: free it with hs_free. A NULL
 * return means "no result" (or "valid", for the validate calls).
 */

#include <stdlib.h>
#include <string.h>

#include <emscripten/emscripten.h>

#include "puzzles.h"

extern const game thegame;

#define API EMSCRIPTEN_KEEPALIVE

static char *dup_or_null(const char *s) { return s ? dupstr(s) : NULL; }

/* Decode a params string over the defaults; NULL if it fails validation. */
static game_params *params_from(const char *encoded, bool full,
                                const char **err)
{
    game_params *p = thegame.default_params();
    const char *e;
    if (encoded && *encoded)
        thegame.decode_params(p, encoded);
    e = thegame.validate_params(p, full);
    if (e) {
        thegame.free_params(p);
        if (err) *err = e;
        return NULL;
    }
    return p;
}

API void hs_free(void *p) { sfree(p); }

API const char *hs_game_name(void) { return thegame.name; }

API int hs_can_solve(void) { return thegame.can_solve; }

API char *hs_default_params(void)
{
    game_params *p = thegame.default_params();
    char *s = thegame.encode_params(p, true);
    thegame.free_params(p);
    return s;
}

/* Returns NULL when valid, else the error message. */
API char *hs_validate_params(const char *encoded, int full)
{
    const char *err = NULL;
    game_params *p = params_from(encoded, full != 0, &err);
    if (!p) return dupstr(err);
    thegame.free_params(p);
    return NULL;
}

/* Re-encode a params string into upstream's canonical form. */
API char *hs_canonical_params(const char *encoded, int full)
{
    game_params *p = params_from(encoded, true, NULL);
    char *s;
    if (!p) return NULL;
    s = thegame.encode_params(p, full != 0);
    thegame.free_params(p);
    return s;
}

/*
 * Presets, flattened to lines of "title<TAB>params". A submenu entry
 * prefixes its title with "Submenu > ".
 */
struct buf { char *s; size_t len, size; };

static void buf_add(struct buf *b, const char *s)
{
    size_t n = strlen(s);
    if (b->len + n + 1 > b->size) {
        b->size = (b->len + n + 1) * 2;
        b->s = sresize(b->s, b->size, char);
    }
    memcpy(b->s + b->len, s, n + 1);
    b->len += n;
}

static void add_menu(struct buf *b, struct preset_menu *m, const char *prefix)
{
    int i;
    for (i = 0; i < m->n_entries; i++) {
        struct preset_menu_entry *e = &m->entries[i];
        if (e->submenu) {
            char *sub = snewn(strlen(prefix) + strlen(e->title) + 4, char);
            sprintf(sub, "%s%s > ", prefix, e->title);
            add_menu(b, e->submenu, sub);
            sfree(sub);
        } else {
            char *enc = thegame.encode_params(e->params, true);
            buf_add(b, prefix);
            buf_add(b, e->title);
            buf_add(b, "\t");
            buf_add(b, enc);
            buf_add(b, "\n");
            sfree(enc);
        }
    }
}

static void free_menu(struct preset_menu *m)
{
    int i;
    for (i = 0; i < m->n_entries; i++) {
        struct preset_menu_entry *e = &m->entries[i];
        sfree(e->title);
        if (e->submenu) free_menu(e->submenu);
        else thegame.free_params(e->params);
    }
    sfree(m->entries);
    sfree(m);
}

API char *hs_presets(void)
{
    struct buf b = { NULL, 0, 0 };
    buf_add(&b, "");
    if (thegame.preset_menu) {
        struct preset_menu *m = thegame.preset_menu();
        add_menu(&b, m, "");
        free_menu(m);
    } else {
        int i;
        char *name;
        game_params *p;
        for (i = 0; thegame.fetch_preset(i, &name, &p); i++) {
            char *enc = thegame.encode_params(p, true);
            buf_add(&b, name);
            buf_add(&b, "\t");
            buf_add(&b, enc);
            buf_add(&b, "\n");
            sfree(enc);
            sfree(name);
            thegame.free_params(p);
        }
    }
    return b.s;
}

/*
 * Generate a puzzle. Returns the game description, or NULL if the
 * params are invalid. *aux_out receives upstream's private solution
 * data (may be NULL); keep it to pass to hs_solve.
 */
API char *hs_new_desc(const char *encoded, const char *seed, char **aux_out)
{
    game_params *p = params_from(encoded, true, NULL);
    random_state *rs;
    char *aux = NULL, *desc;
    if (aux_out) *aux_out = NULL;
    if (!p) return NULL;
    rs = random_new(seed, strlen(seed));
    desc = thegame.new_desc(p, rs, &aux, true);
    random_free(rs);
    thegame.free_params(p);
    if (aux_out) *aux_out = aux; else sfree(aux);
    return desc;
}

/* Returns NULL when valid, else the error message. */
API char *hs_validate_desc(const char *encoded, const char *desc)
{
    const char *err = NULL;
    game_params *p = params_from(encoded, false, &err);
    if (!p) return dupstr(err);
    err = thegame.validate_desc(p, desc);
    thegame.free_params(p);
    return dup_or_null(err);
}

/* Build the starting state. Returns NULL for invalid params or desc. */
API game_state *hs_new_game(const char *encoded, const char *desc)
{
    game_params *p = params_from(encoded, false, NULL);
    game_state *s;
    if (!p) return NULL;
    if (thegame.validate_desc(p, desc)) {
        thegame.free_params(p);
        return NULL;
    }
    s = thegame.new_game(NULL, p, desc);
    thegame.free_params(p);
    return s;
}

API void hs_free_game(game_state *s) { if (s) thegame.free_game(s); }

API game_state *hs_dup_game(const game_state *s) { return thegame.dup_game(s); }

/* Apply a move string. Returns a new state, or NULL if the move is invalid. */
API game_state *hs_execute_move(const game_state *s, const char *move)
{
    return thegame.execute_move(s, move);
}

/* +1 solved, 0 in progress, -1 lost. */
API int hs_status(const game_state *s) { return thegame.status(s); }

/*
 * Solve from `curr`, given the starting state and the aux string from
 * hs_new_desc (or NULL). Returns a move string for hs_execute_move, or
 * NULL with *err_out set to an error message.
 */
API char *hs_solve(const game_state *orig, const game_state *curr,
                   const char *aux, char **err_out)
{
    const char *err = NULL;
    char *move;
    if (err_out) *err_out = NULL;
    if (!thegame.can_solve) {
        if (err_out) *err_out = dupstr("This game cannot be solved");
        return NULL;
    }
    move = thegame.solve(orig, curr, aux, &err);
    if (!move && err_out)
        *err_out = dupstr(err ? err : "Unable to solve");
    return move;
}

/*
 * The game's state as JSON, for the TypeScript board. Each game defines
 * this in wasm/games/<game>-state.c; opts carries game-specific "k=v;k=v"
 * options. Games without an exporter return NULL.
 */
__attribute__((weak)) char *hs_export_state(const game_state *s,
                                             const char *opts)
{
    return NULL;
}

API char *hs_state_json(const game_state *s, const char *opts)
{
    return hs_export_state(s, opts ? opts : "");
}

/*
 * Mines makes its layout on the first click and hands the real game
 * description to the midend. Games are built with the midend call
 * renamed to this function (see scripts/build-wasm.sh), which keeps the
 * latest description for hs_take_superseded_desc.
 */
static char *superseded_desc, *superseded_privdesc;

void hs_supersede_game_desc(midend *me, const char *desc, const char *privdesc)
{
    sfree(superseded_desc);
    sfree(superseded_privdesc);
    superseded_desc = dupstr(desc);
    superseded_privdesc = privdesc ? dupstr(privdesc) : NULL;
}

/* The description a move superseded, or NULL; clears it. */
API char *hs_take_superseded_desc(char **privdesc_out)
{
    char *d = superseded_desc;
    if (privdesc_out) *privdesc_out = superseded_privdesc;
    else sfree(superseded_privdesc);
    superseded_desc = superseded_privdesc = NULL;
    return d;
}

/* Text rendering of a state, or NULL if the game cannot format it. */
API char *hs_text_format(const char *encoded, const game_state *s)
{
    game_params *p;
    char *ret = NULL;
    if (!thegame.can_format_as_text_ever) return NULL;
    p = params_from(encoded, false, NULL);
    if (!p) return NULL;
    if (thegame.can_format_as_text_now(p))
        ret = thegame.text_format(s);
    thegame.free_params(p);
    return ret;
}
