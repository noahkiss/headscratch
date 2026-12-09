/* State exporter for Slant. See wasm/hsjson.h. */
#include "slant.c"
#include "hsjson.h"

/*
 * cells: per square (y*w+x), -1 for "\", +1 for "/", 0 blank.
 *   Moves: "\x,y", "/x,y", "Cx,y" (clear); several joined by ";".
 * clues: per grid point ((w+1)*(h+1), y*(w+1)+x), the clue or -1.
 * clueErr: per point, 1 where upstream marks the clue as impossible.
 * clueDone: per point, 1 where the clue has exactly its count of lines
 *   and every other line around it already points away.
 * loopErr: per square, 1 where the slash lies on a loop.
 * grounded: per square, 1 where the slash joins the border.
 *   (Upstream keeps these three in one array with mixed indexing; they are
 *   split here.)
 * completed, usedSolve: upstream's flags.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->p.w, h = s->p.h, W = w + 1, H = h + 1, x, y;
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "usedSolve", s->used_solve);
    js_iarr(&j, "cells", s->soln, w * h);
    js_iarr(&j, "clues", s->clues->clues, W * H);

    js_key(&j, "clueErr"); js_arr(&j);
    for (y = 0; y < H; y++)
        for (x = 0; x < W; x++)
            js_ival(&j, s->clues->clues[y*W+x] >= 0 &&
                        (s->errors[y*W+x] & ERR_VERTEX) ? 1 : 0);
    js_end_arr(&j);

    js_key(&j, "clueDone"); js_arr(&j);
    for (y = 0; y < H; y++)
        for (x = 0; x < W; x++) {
            int c = s->clues->clues[y*W+x];
            js_ival(&j, c >= 0 &&
                    vertex_degree(w, h, s->soln, x, y, false, NULL, NULL) == c &&
                    vertex_degree(w, h, s->soln, x, y, true, NULL, NULL) == 4 - c);
        }
    js_end_arr(&j);

    js_key(&j, "loopErr"); js_arr(&j);
    for (y = 0; y < h; y++)
        for (x = 0; x < w; x++)
            js_ival(&j, (s->errors[y*W+x] & ERR_SQUARE) ? 1 : 0);
    js_end_arr(&j);

    js_key(&j, "grounded"); js_arr(&j);
    for (y = 0; y < h; y++)
        for (x = 0; x < w; x++)
            js_ival(&j, (s->errors[y*w+x] & BORDER_EDGE) ? 1 : 0);
    js_end_arr(&j);

    js_end_obj(&j);
    return js_done(&j);
}
