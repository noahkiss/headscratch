/* State exporter for Untangle. See wasm/hsjson.h. */
#include "untangle.c"
#include "hsjson.h"

/*
 * n: number of points.
 * size: the board extent; points lie in [0, size) on both axes.
 * x, y: each point's position, in board units (upstream's x/d, y/d).
 * edges: [a, b] pairs (a < b), in upstream's edge order.
 * crossed: per edge, 1 if it crosses another edge.
 * completed: no edge crosses another (stays true once reached);
 * cheated: the solver moved the points.
 * Move a point with "P<i>:<x>,<y>/<d>": position x/d, y/d, d > 0, and
 *   0 <= x/d, y/d < size.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int n = s->params.n, i;
    edge *e;
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "n", n);
    js_int(&j, "size", s->w);
    js_key(&j, "x"); js_arr(&j);
    for (i = 0; i < n; i++) js_fval(&j, (double)s->pts[i].x / s->pts[i].d);
    js_end_arr(&j);
    js_key(&j, "y"); js_arr(&j);
    for (i = 0; i < n; i++) js_fval(&j, (double)s->pts[i].y / s->pts[i].d);
    js_end_arr(&j);
    js_key(&j, "edges"); js_arr(&j);
    for (i = 0; (e = index234(s->graph->edges, i)) != NULL; i++) {
        js_arr(&j); js_ival(&j, e->a); js_ival(&j, e->b); js_end_arr(&j);
    }
    js_end_arr(&j);
    js_key(&j, "crossed"); js_arr(&j);
    for (i = 0; index234(s->graph->edges, i) != NULL; i++) js_ival(&j, s->crosses[i] ? 1 : 0);
    js_end_arr(&j);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "cheated", s->cheated);
    js_end_obj(&j);
    (void)opts;
    return js_done(&j);
}
