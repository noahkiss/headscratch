/* State exporter for Map. See wasm/hsjson.h. */
#include "map.c"
#include "hsjson.h"

/*
 * w, h, n (regions), completed, cheated.
 * map: 4*w*h region numbers. Each cell is cut into four triangles that
 *   meet at its centre: entry q*w*h + y*w+x is the region of triangle q
 *   (0 top, 1 bottom, 2 left, 3 right) of cell (x, y). A region boundary
 *   can run along a cell's diagonal.
 * colour: n, each region's colour 0-3, or -1 if blank.
 * pencil: n, each blank region's pencil marks, bit c for colour c.
 * fixed: n, 1 for the regions coloured by the puzzle (they cannot change).
 * labelX, labelY: n, a point inside each region, on the doubled grid
 *   (even = grid line, odd = cell centre). Upstream puts region numbers
 *   here.
 * errors: [x2, y2] per border between two touching regions of the same
 *   colour, a point on that border on the doubled grid.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->p.w, h = s->p.h, n = s->p.n, i;
    struct js j;

    (void)opts;
    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_int(&j, "n", n);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "cheated", s->cheated);
    js_iarr(&j, "map", s->map->map, 4 * w * h);
    js_iarr(&j, "colour", s->colouring, n);
    js_iarr(&j, "pencil", s->pencil, n);
    js_key(&j, "fixed"); js_arr(&j);
    for (i = 0; i < n; i++) js_ival(&j, s->map->immutable[i] ? 1 : 0);
    js_end_arr(&j);
    js_iarr(&j, "labelX", s->map->regionx, n);
    js_iarr(&j, "labelY", s->map->regiony, n);
    js_key(&j, "errors"); js_arr(&j);
    for (i = 0; i < s->map->ngraph; i++) {
        int v1 = s->map->graph[i] / n, v2 = s->map->graph[i] % n;
        if (s->colouring[v1] < 0 || s->colouring[v1] != s->colouring[v2]) continue;
        js_arr(&j);
        js_ival(&j, s->map->edgex[i]);
        js_ival(&j, s->map->edgey[i]);
        js_end_arr(&j);
    }
    js_end_arr(&j);
    js_end_obj(&j);
    return js_done(&j);
}
