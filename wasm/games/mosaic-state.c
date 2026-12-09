/* State exporter for Mosaic. See wasm/hsjson.h. */
#include "mosaic.c"
#include "hsjson.h"

/*
 * cells: per cell, upstream's cells_contents bits: low two bits are the
 *   player's mark (0 unmarked, 1 filled, 2 empty); 4 a clue that is met
 *   exactly, 8 a clue that cannot be met.
 * clues: the clue shown in a cell, or -1 where there is none.
 * cluesLeft: clues not yet met (0 means solved).
 * cheated: the puzzle was solved with Solve.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->width, h = s->height, i;
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_int(&j, "cluesLeft", s->not_completed_clues);
    js_bool(&j, "cheated", s->cheating);
    js_iarr(&j, "cells", s->cells_contents, w * h);
    js_key(&j, "clues"); js_arr(&j);
    for (i = 0; i < w * h; i++)
        js_ival(&j, s->board->actual_board[i].shown ? s->board->actual_board[i].clue : -1);
    js_end_arr(&j);
    js_end_obj(&j);
    return js_done(&j);
}
