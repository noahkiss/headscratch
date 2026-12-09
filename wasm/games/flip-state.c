/* State exporter for Flip. See wasm/hsjson.h. */
#include "flip.c"
#include "hsjson.h"

/*
 * w, h: the grid. moves: flips made. completed: every square is lit.
 * cheated: Solve was used.
 * lit: per cell (y * w + x), 1 when the square is lit (the goal), 0 dark.
 * hint: per cell, 1 where Solve says to flip. Solve does not flip
 *   anything: upstream marks these squares and the player taps each one.
 *   Flipping a square toggles its own mark, so the marks stay a full
 *   solution from the current position. All 0 unless Solve was used.
 * affects: per cell, the cells (indices) that flipping it toggles.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->w, h = s->h, wh = w * h, i, k;
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_int(&j, "moves", s->moves);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "cheated", s->cheated);
    js_key(&j, "lit"); js_arr(&j);
    for (i = 0; i < wh; i++) js_ival(&j, !(s->grid[i] & 1));
    js_end_arr(&j);
    js_key(&j, "hint"); js_arr(&j);
    for (i = 0; i < wh; i++) js_ival(&j, s->hints_active && (s->grid[i] & 2));
    js_end_arr(&j);
    js_key(&j, "affects"); js_arr(&j);
    for (i = 0; i < wh; i++) {
        js_arr(&j);
        for (k = 0; k < wh; k++)
            if (s->matrix->matrix[i * wh + k]) js_ival(&j, k);
        js_end_arr(&j);
    }
    js_end_arr(&j);
    js_end_obj(&j);
    return js_done(&j);
}
