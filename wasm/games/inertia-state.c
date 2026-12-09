/* State exporter for Inertia. See wasm/hsjson.h. */
#include "inertia.c"
#include "hsjson.h"

/*
 * w, h: grid size.
 * cells: y*w+x -> 0 blank, 1 gem, 2 mine, 3 stop, 4 wall.
 * px, py: the ball. dead: it ran into a mine (upstream never reports a
 *   loss: the player undoes and carries on).
 * gems: gems left. distance: squares travelled by the last move.
 * hint: after Solve, the direction of the next move on the solution path
 *   (0 up, then clockwise in eighths: 1 up-right ... 7 up-left), else -1.
 * cheated: Solve has been used.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->p.w, h = s->p.h, i;
    int hint = -1;
    struct js j;

    if (!s->dead && s->soln && s->solnpos < s->soln->len)
        hint = s->soln->list[s->solnpos];

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_key(&j, "cells"); js_arr(&j);
    for (i = 0; i < w*h; i++) {
        char c = s->grid[i];
        js_ival(&j, c == GEM ? 1 : c == MINE ? 2 : c == STOP ? 3 : c == WALL ? 4 : 0);
    }
    js_end_arr(&j);
    js_int(&j, "px", s->px);
    js_int(&j, "py", s->py);
    js_bool(&j, "dead", s->dead);
    js_int(&j, "gems", s->gems);
    js_int(&j, "distance", s->distance_moved);
    js_int(&j, "hint", hint);
    js_bool(&j, "cheated", s->cheated);
    js_end_obj(&j);
    return js_done(&j);
}
