/* State exporter for Pegs. See wasm/hsjson.h. */
#include "pegs.c"
#include "hsjson.h"

/*
 * w, h: the grid. completed: one peg is left (upstream's win).
 * grid: per cell (y * w + x), 0 hole, 1 peg, 2 off the board.
 * pegs: pegs left.
 * jumps: per cell, the cells a peg there can jump to now (the moves
 *   execute_move accepts), empty for holes and stuck pegs.
 * stuck: pegs remain but none can jump (upstream does not end the
 *   game; undo is the way out).
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->w, h = s->h, i, d, pegs = 0, moves = 0;
    static const int dx[4] = { 1, -1, 0, 0 }, dy[4] = { 0, 0, 1, -1 };
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "completed", s->completed);
    js_iarr(&j, "grid", s->grid, w * h);
    js_key(&j, "jumps"); js_arr(&j);
    for (i = 0; i < w * h; i++) {
        int x = i % w, y = i / w;
        js_arr(&j);
        if (s->grid[i] == GRID_PEG) {
            pegs++;
            for (d = 0; d < 4; d++) {
                int mx = x + dx[d], my = y + dy[d];
                int tx = x + 2 * dx[d], ty = y + 2 * dy[d];
                if (tx < 0 || tx >= w || ty < 0 || ty >= h) continue;
                if (s->grid[my * w + mx] == GRID_PEG && s->grid[ty * w + tx] == GRID_HOLE) {
                    js_ival(&j, ty * w + tx);
                    moves++;
                }
            }
        }
        js_end_arr(&j);
    }
    js_end_arr(&j);
    js_int(&j, "pegs", pegs);
    js_bool(&j, "stuck", pegs > 1 && moves == 0);
    js_end_obj(&j);
    return js_done(&j);
}
