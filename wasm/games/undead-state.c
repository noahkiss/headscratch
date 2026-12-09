/* State exporter for Undead. See wasm/hsjson.h. */
#include "undead.c"
#include "hsjson.h"

/* One side's clues, in grid order, as {v, err, done} arrays. */
static void hs_side(struct js *j, const char *key, const game_state *s,
                    int x0, int y0, int dx, int dy, int n)
{
    int k, W = s->common->params.w + 2;
    js_key(j, key); js_obj(j);
    js_key(j, "v"); js_arr(j);
    for (k = 0; k < n; k++) js_ival(j, s->common->grid[(x0 + k*dx) + (y0 + k*dy) * W]);
    js_end_arr(j);
    js_key(j, "err"); js_arr(j);
    for (k = 0; k < n; k++) js_bval(j, s->hint_errors[clue_index(s, x0 + k*dx, y0 + k*dy)]);
    js_end_arr(j);
    js_key(j, "done"); js_arr(j);
    for (k = 0; k < n; k++) js_bval(j, s->hints_done[clue_index(s, x0 + k*dx, y0 + k*dy)]);
    js_end_arr(j);
    js_end_obj(j);
}

/*
 * Inner cells are indexed y * w + x (no border).
 * kind: 0 a monster square, 1 a "\" mirror, 2 a "/" mirror.
 * slot: the monster index the moves name (G<slot>, g<slot>, E<slot>), or -1.
 * monster: 0 none, 1 ghost, 2 vampire, 4 zombie.
 * pencil: pencil-mark bits, same values.
 * fixed: 1 for a monster the puzzle gives.
 * errors: 1 where upstream marks the square in error.
 * top, bottom (left to right), left, right (top to bottom): the clues,
 *   each {v, err, done}. "done" is the player's own tick (move D<x>,<y>,
 *   in bordered coordinates).
 * totals, placed, countErr: per monster type (ghost, vampire, zombie).
 * solved; cheated is true once the solver filled the grid.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->common->params.w, h = s->common->params.h, W = w + 2;
    int x, y, i, placed[3] = { 0, 0, 0 };
    struct js j;

    for (i = 0; i < s->common->num_total; i++) {
        if (s->guess[i] == 1) placed[0]++;
        if (s->guess[i] == 2) placed[1]++;
        if (s->guess[i] == 4) placed[2]++;
    }

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "solved", s->solved);
    js_bool(&j, "cheated", s->cheated);
#define CELLS(key, expr) do { js_key(&j, key); js_arr(&j); \
    for (y = 1; y <= h; y++) for (x = 1; x <= w; x++) { \
        int xy = x + y * W, xi = s->common->xinfo[xy]; (void)xi; js_ival(&j, (expr)); } \
    js_end_arr(&j); } while (0)
    CELLS("kind", s->common->grid[xy] == CELL_MIRROR_L ? 1 : s->common->grid[xy] == CELL_MIRROR_R ? 2 : 0);
    CELLS("slot", xi >= 0 ? xi : -1);
    CELLS("monster", xi >= 0 && s->guess[xi] != 7 ? s->guess[xi] : 0);
    CELLS("pencil", xi >= 0 && s->guess[xi] == 7 ? s->pencils[xi] : 0);
    CELLS("fixed", xi >= 0 && s->common->fixed[xi] ? 1 : 0);
    CELLS("errors", s->cell_errors[xy] ? 1 : 0);
#undef CELLS
    hs_side(&j, "top", s, 1, 0, 1, 0, w);
    hs_side(&j, "bottom", s, 1, h + 1, 1, 0, w);
    hs_side(&j, "left", s, 0, 1, 0, 1, h);
    hs_side(&j, "right", s, w + 1, 1, 0, 1, h);
    js_key(&j, "totals"); js_arr(&j);
    js_ival(&j, s->common->num_ghosts);
    js_ival(&j, s->common->num_vampires);
    js_ival(&j, s->common->num_zombies);
    js_end_arr(&j);
    js_iarr(&j, "placed", placed, 3);
    js_key(&j, "countErr"); js_arr(&j);
    for (i = 0; i < 3; i++) js_bval(&j, s->count_errors[i]);
    js_end_arr(&j);
    js_end_obj(&j);
    (void)opts;
    return js_done(&j);
}
