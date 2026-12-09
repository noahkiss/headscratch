/* State exporter for Tents. See wasm/hsjson.h. */
#include "tents.c"
#include "hsjson.h"

/*
 * grid: per cell, 0 blank, 1 tree, 2 tent, 3 grass (marked "no tent").
 * cols, rows: the clue for each column (left to right) and row (top
 *   to bottom).
 * errors: per cell, upstream's find_errors bits: 1<<4 .. 1<<11 mark a
 *   tent touching another tent (top-left, top, top-right, left, right,
 *   bottom-left, bottom, bottom-right); 1<<12 marks a tree or tent in a
 *   group that cannot pair up.
 * colErrors, rowErrors: 1 where that clue cannot be met.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->p.w, h = s->p.h;
    int *errors = find_errors(s, s->grid);
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "usedSolve", s->used_solve);
    js_iarr(&j, "grid", s->grid, w * h);
    js_iarr(&j, "cols", s->numbers->numbers, w);
    js_iarr(&j, "rows", s->numbers->numbers + w, h);
    js_iarr(&j, "errors", errors, w * h);
    js_iarr(&j, "colErrors", errors + w * h, w);
    js_iarr(&j, "rowErrors", errors + w * h + w, h);
    js_end_obj(&j);
    sfree(errors);
    return js_done(&j);
}
