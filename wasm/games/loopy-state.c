/* State exporter for Loopy. See wasm/hsjson.h and wasm/hsgrid.h. */
#include "loopy.c"
#include "hsgrid.h"

/*
 * lines: per grid edge, 0 on the loop (yes), 1 unknown, 2 crossed out (no).
 *   Move strings name an edge by its index here: "<i>y", "<i>n", "<i>u",
 *   and several may run together ("3y4y9y").
 * errors: per edge, 1 where upstream lights the line as a mistake.
 * clues: per face, the clue number or -1.
 * clueState: per face, 0 plain, 1 contradicted, 2 satisfied, as game_redraw
 *   decides (including its "exactly one loop" rule).
 * incentres: per face, x,y of the largest inscribed circle's centre, where
 *   upstream writes the clue.
 * solved, cheated, exactlyOneLoop: upstream's flags.
 * grid: the grid.c grid (hsgrid.h). opts "nogrid=1" leaves it out.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    grid *g = s->game_grid;
    int i;
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "gridType", s->grid_type);
    js_bool(&j, "solved", s->solved);
    js_bool(&j, "cheated", s->cheated);
    js_bool(&j, "exactlyOneLoop", s->exactly_one_loop);
    js_iarr(&j, "lines", s->lines, g->num_edges);
    js_iarr(&j, "errors", s->line_errors, g->num_edges);
    js_iarr(&j, "clues", s->clues, g->num_faces);

    js_key(&j, "clueState"); js_arr(&j);
    for (i = 0; i < g->num_faces; i++) {
        grid_face *f = g->faces[i];
        int n = s->clues[i], sides = f->order, yes, no;
        if (n < 0) { js_ival(&j, 0); continue; }
        yes = face_order(s, i, LINE_YES);
        no = s->exactly_one_loop ? sides - yes : face_order(s, i, LINE_NO);
        js_ival(&j, (yes > n || no > sides - n) ? 1 :
                    (yes == n && no == sides - n) ? 2 : 0);
    }
    js_end_arr(&j);

    js_key(&j, "incentres"); js_arr(&j);
    for (i = 0; i < g->num_faces; i++) {
        grid_face *f = g->faces[i];
        grid_find_incentre(f);
        js_ival(&j, f->ix);
        js_ival(&j, f->iy);
    }
    js_end_arr(&j);

    if (!js_opt_int(opts, "nogrid", 0)) js_grid(&j, "grid", g);
    js_end_obj(&j);
    return js_done(&j);
}
