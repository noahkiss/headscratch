/*
 * hsgrid.h: export a grid.c grid (squares, hexagons, Penrose, hats...)
 * as JSON, for games built on grid.c (Mines, Loopy).
 *
 *   "grid": { "dots": [x0,y0,x1,y1,...], "faces": [[d,d,d,d],...],
 *             "edges": [[dot1,dot2,face1,face2],...],
 *             "bounds": [xmin,ymin,xmax,ymax], "tilesize": n }
 *
 * Coordinates are grid.c's own integer units; a face lists its dots in
 * order around it. Edge faces are -1 for the outside.
 */
#ifndef HSGRID_H
#define HSGRID_H

#include "grid.h"
#include "hsjson.h"

static void js_grid(struct js *j, const char *key, const grid *g)
{
    int i, k;
    js_key(j, key);
    js_obj(j);
    js_key(j, "dots"); js_arr(j);
    for (i = 0; i < g->num_dots; i++) { js_ival(j, g->dots[i]->x); js_ival(j, g->dots[i]->y); }
    js_end_arr(j);
    js_key(j, "faces"); js_arr(j);
    for (i = 0; i < g->num_faces; i++) {
        js_arr(j);
        for (k = 0; k < g->faces[i]->order; k++) js_ival(j, g->faces[i]->dots[k]->index);
        js_end_arr(j);
    }
    js_end_arr(j);
    js_key(j, "edges"); js_arr(j);
    for (i = 0; i < g->num_edges; i++) {
        const grid_edge *e = g->edges[i];
        js_arr(j);
        js_ival(j, e->dot1->index);
        js_ival(j, e->dot2->index);
        js_ival(j, e->face1 ? e->face1->index : -1);
        js_ival(j, e->face2 ? e->face2->index : -1);
        js_end_arr(j);
    }
    js_end_arr(j);
    js_key(j, "bounds"); js_arr(j);
    js_ival(j, g->lowest_x); js_ival(j, g->lowest_y);
    js_ival(j, g->highest_x); js_ival(j, g->highest_y);
    js_end_arr(j);
    js_int(j, "tilesize", g->tilesize);
    js_end_obj(j);
}

#endif
