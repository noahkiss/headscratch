/* State exporter for Range. See wasm/hsjson.h. */
#include "range.c"
#include "hsjson.h"

/*
 * grid: per cell, -2 black, -1 dotted (marked white), 0 undecided, or
 *   the clue (> 0) on a numbered cell.
 * errors: 1 where upstream's find_errors highlights the cell.
 * hint: upstream's next deduction as a move string ("B,r,c" or "W,r,c",
 *   row first), or null when it has none.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->params.w, h = s->params.h, n = w * h;
    bool *errors = snewn(n, bool);
    move *buf = snewn(n, move), *end;
    char hint[40];
    struct js j;

    memset(errors, 0, n * sizeof(bool));
    find_errors(s, errors);
    end = solve_internal(s, buf, DIFF_RECURSION);
    if (end != NULL && end > buf)
        sprintf(hint, "%c,%d,%d", buf->colour == M_BLACK ? 'B' : 'W',
                buf->square.r, buf->square.c);
    else
        hint[0] = '\0';

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "solved", s->was_solved);
    js_bool(&j, "cheated", s->has_cheated);
    js_iarr(&j, "grid", s->grid, n);
    js_iarr(&j, "errors", errors, n);
    js_str(&j, "hint", hint[0] ? hint : NULL);
    js_end_obj(&j);
    sfree(errors);
    sfree(buf);
    return js_done(&j);
}
