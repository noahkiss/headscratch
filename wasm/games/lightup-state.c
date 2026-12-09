/* State exporter for Light Up. See wasm/hsjson.h. */
#include "lightup.c"
#include "hsjson.h"

/*
 * cells: per cell, upstream's display flags (tile_flags): 1 black,
 *   2 numbered, 4 lit, 8 light, 16 light lit by another light (error),
 *   64 clue that cannot be met (error), 256 marked "no light here".
 * clues: the clue on a numbered black cell, else -1.
 * done: 1 on a numbered cell with exactly its count of lights, else 0.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->w, h = s->h, x, y;
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "usedSolve", s->used_solve);
    js_key(&j, "cells"); js_arr(&j);
    for (y = 0; y < h; y++)
        for (x = 0; x < w; x++)
            js_ival(&j, tile_flags(NULL, s, NULL, x, y, false));
    js_end_arr(&j);
    js_key(&j, "clues"); js_arr(&j);
    for (y = 0; y < h; y++)
        for (x = 0; x < w; x++)
            js_ival(&j, (GRID(s, flags, x, y) & F_NUMBERED) ? GRID(s, lights, x, y) : -1);
    js_end_arr(&j);
    js_key(&j, "done"); js_arr(&j);
    for (y = 0; y < h; y++)
        for (x = 0; x < w; x++)
            js_ival(&j, (GRID(s, flags, x, y) & F_NUMBERED) &&
                        number_correct((game_state *)s, x, y) ? 1 : 0);
    js_end_arr(&j);
    js_end_obj(&j);
    return js_done(&j);
}
