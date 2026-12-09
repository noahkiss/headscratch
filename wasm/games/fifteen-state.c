/* State exporter for Fifteen. See wasm/hsjson.h. */
#include "fifteen.c"
#include "hsjson.h"

/*
 * w, h: grid size.
 * tiles: y*w+x -> tile number, 0 for the gap.
 * gap: index of the gap.
 * home: 1 where the tile already sits in its solved place.
 * hintX, hintY: the tile upstream's hint key ('h') would move, -1 when solved.
 * moves: tiles moved so far. completed: move count at completion, or 0.
 * usedSolve: the grid was replaced by Solve.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int i, hx = -1, hy = -1;
    struct js j;

    if (!s->completed && !is_completed(s->tiles, s->n)) {
        if (!compute_hint(s, &hx, &hy)) hx = hy = -1;
    }

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", s->w);
    js_int(&j, "h", s->h);
    js_iarr(&j, "tiles", s->tiles, s->n);
    js_int(&j, "gap", s->gap_pos);
    js_key(&j, "home"); js_arr(&j);
    for (i = 0; i < s->n; i++) js_ival(&j, s->tiles[i] && s->tiles[i] == i + 1 ? 1 : 0);
    js_end_arr(&j);
    js_int(&j, "hintX", hx);
    js_int(&j, "hintY", hy);
    js_int(&j, "moves", s->movecount);
    js_int(&j, "completed", s->completed);
    js_bool(&j, "usedSolve", s->used_solve);
    js_end_obj(&j);
    return js_done(&j);
}
