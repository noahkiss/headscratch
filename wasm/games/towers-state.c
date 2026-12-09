/* State exporter for Towers. See wasm/hsjson.h. */
#include "towers.c"
#include "hsjson.h"

/*
 * w: side of the grid; tower heights run 1..w.
 * grid: per-cell height, 0 when empty. immutable: 1 for given towers.
 * pencil: per-cell bitmask of pencil marks, bit n for height n.
 * clues: 4w clues, 0 for none: first w along the top (left to right),
 *   then w along the bottom, w down the left, w down the right.
 * done: per clue, 1 when the player has ticked it off ("D" moves).
 * errors: per-cell, 1 when the height repeats in its row or column.
 * clueErrors: per clue, 1 when the towers seen from it are wrong.
 * Both error arrays come from upstream's check_errors.
 * completed, cheated: upstream's flags.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->par.w, a = w * w, W = w + 2, i, x, y;
    bool *err = snewn(W * W, bool);
    struct js j;

    check_errors(s, err);

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "cheated", s->cheated);
    js_iarr(&j, "grid", s->grid, a);
    js_key(&j, "immutable"); js_arr(&j);
    for (i = 0; i < a; i++) js_ival(&j, s->clues->immutable[i] ? 1 : 0);
    js_end_arr(&j);
    js_iarr(&j, "pencil", s->pencil, a);
    js_iarr(&j, "clues", s->clues->clues, 4 * w);
    js_key(&j, "done"); js_arr(&j);
    for (i = 0; i < 4 * w; i++) js_ival(&j, s->clues_done[i] ? 1 : 0);
    js_end_arr(&j);
    js_key(&j, "errors"); js_arr(&j);
    for (i = 0; i < a; i++) js_ival(&j, err[(i / w + 1) * W + (i % w + 1)] ? 1 : 0);
    js_end_arr(&j);
    js_key(&j, "clueErrors"); js_arr(&j);
    for (i = 0; i < 4 * w; i++) {
        CLUEPOS(x, y, i, w);
        js_ival(&j, err[(y + 1) * W + (x + 1)] ? 1 : 0);
    }
    js_end_arr(&j);
    js_end_obj(&j);

    sfree(err);
    return js_done(&j);
}
