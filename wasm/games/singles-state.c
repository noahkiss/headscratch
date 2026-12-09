/* State exporter for Singles. See wasm/hsjson.h. */
#include "singles.c"
#include "hsjson.h"

/*
 * nums: the number in each cell.
 * flags: per cell, 1 shaded black, 2 circled (kept white), 4 marked as
 *   an error by upstream's check_complete after the last move.
 * impossible: upstream found the puzzle has no solution (only for
 *   puzzles typed in by hand).
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int i;
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", s->w);
    js_int(&j, "h", s->h);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "usedSolve", s->used_solve);
    js_bool(&j, "impossible", s->impossible);
    js_iarr(&j, "nums", s->nums, s->n);
    js_key(&j, "flags"); js_arr(&j);
    for (i = 0; i < s->n; i++) js_ival(&j, s->flags[i] & (F_BLACK | F_CIRCLE | F_ERROR));
    js_end_arr(&j);
    js_end_obj(&j);
    return js_done(&j);
}
