/* State exporter for Cube. See wasm/hsjson.h. */
#include "cube.c"
#include "hsjson.h"

/* Frames exported for the roll from the previous square, not counting the rest pose. */
#define HS_ROLL_FRAMES 10

/*
 * The polyhedron posed as upstream's game_redraw draws it: rolled by
 * `angle` about the edge (pkey, gkey) of grid square `square`. Writes an
 * array of the faces that face the viewer, each {f, pts, n}: the face
 * index, its projected corners (grid units, flat x,y pairs) and its
 * normal after the roll (for shading).
 */
static void hs_faces(struct js *j, const game_state *state, int square,
                     const int *pkey, const int *gkey, float angle)
{
    const struct grid_square *sq = &state->grid->squares[square];
    struct solid *poly = transform_poly(state->solid, sq->flip, pkey[0], pkey[1], angle);
    float t[3];
    int i, k;

    for (i = 0; i < 3; i++) {
        float tc = 0.0F;
        for (k = 0; k < 2; k++) {
            float g = i < 2 ? sq->points[gkey[k]*2+i] : 0.0F;
            tc += g - poly->vertices[pkey[k]*3+i];
        }
        t[i] = tc / 2;
    }
    for (i = 0; i < poly->nvertices; i++)
        for (k = 0; k < 3; k++)
            poly->vertices[i*3+k] += t[k];

    js_arr(j);
    for (i = 0; i < poly->nfaces; i++) {
        float pts[8];
        float v1x, v1y, v2x, v2y;
        for (k = 0; k < poly->order; k++) {
            int f = poly->faces[i*poly->order + k];
            pts[k*2] = poly->vertices[f*3+0] - poly->vertices[f*3+2] * poly->shear;
            pts[k*2+1] = poly->vertices[f*3+1] - poly->vertices[f*3+2] * poly->shear;
        }
        v1x = pts[2]-pts[0]; v1y = pts[3]-pts[1];
        v2x = pts[4]-pts[2]; v2y = pts[5]-pts[3];
        if (v1x * v2y - v1y * v2x <= 0)
            continue;                  /* facing away */
        js_obj(j);
        js_int(j, "f", i);
        js_key(j, "pts"); js_arr(j);
        for (k = 0; k < poly->order*2; k++) js_fval(j, pts[k]);
        js_end_arr(j);
        js_key(j, "n"); js_arr(j);
        for (k = 0; k < 3; k++) js_fval(j, poly->normals[i*3+k]);
        js_end_arr(j);
        js_end_obj(j);
    }
    js_end_arr(j);
    sfree(poly);
}

/*
 * All coordinates are in upstream's grid units (one square or triangle
 * side is 1).
 * box: [x, y, w, h] of the arena, border included.
 * squares: each grid square's corners, flat x,y pairs. blue: 1 per blue square.
 * current: the square the polyhedron sits on; cx, cy its centre.
 * shape: 4 for a square, 3 for an up-pointing triangle, -3 for a down-pointing one.
 * canMove: [L, R, U, D], 1 where a roll that way stays on the grid.
 * faceColours: per face of the solid, 1 if blue.
 * faces: the faces in view at rest (see hs_faces).
 * roll: for a state reached by a roll, HS_ROLL_FRAMES poses from the start
 *   of the roll; draw them with the colours of the state before it.
 * nfaces, moves, completed (move count at completion, or 0).
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    struct bbox bb = find_bbox(&s->params);
    const struct grid_square *cur = &s->grid->squares[s->current];
    int i, k, skey[2], dkey[2];
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_key(&j, "box"); js_arr(&j);
    js_fval(&j, bb.l - s->solid->border);
    js_fval(&j, bb.u - s->solid->border);
    js_fval(&j, bb.r - bb.l + 2 * s->solid->border);
    js_fval(&j, bb.d - bb.u + 2 * s->solid->border);
    js_end_arr(&j);

    js_key(&j, "squares"); js_arr(&j);
    for (i = 0; i < s->grid->nsquares; i++) {
        js_arr(&j);
        for (k = 0; k < s->grid->squares[i].npoints * 2; k++)
            js_fval(&j, s->grid->squares[i].points[k]);
        js_end_arr(&j);
    }
    js_end_arr(&j);
    js_key(&j, "blue"); js_arr(&j);
    for (i = 0; i < s->grid->nsquares; i++) js_ival(&j, GET_SQUARE(s, i));
    js_end_arr(&j);

    js_int(&j, "current", s->current);
    js_num(&j, "cx", cur->x);
    js_num(&j, "cy", cur->y);
    js_int(&j, "shape", cur->npoints == 4 ? 4 : cur->directions[UP] == 0 ? 3 : -3);
    js_key(&j, "canMove"); js_arr(&j);
    for (i = LEFT; i <= DOWN; i++) js_ival(&j, find_move_dest(s, i, skey, dkey) >= 0);
    js_end_arr(&j);

    js_int(&j, "nfaces", s->solid->nfaces);
    js_iarr(&j, "faceColours", s->facecolours, s->solid->nfaces);
    js_key(&j, "faces");
    hs_faces(&j, s, s->current, s->dpkey, s->dgkey, 0.0F);
    js_key(&j, "roll");
    if (s->movecount > 0) {
        js_arr(&j);
        for (k = 0; k < HS_ROLL_FRAMES; k++)
            hs_faces(&j, s, s->previous, s->spkey, s->sgkey, s->angle * k / HS_ROLL_FRAMES);
        js_end_arr(&j);
    } else {
        js_raw(&j, "null");
        j.need_comma = true;
    }
    js_int(&j, "moves", s->movecount);
    js_int(&j, "completed", s->completed);
    js_end_obj(&j);
    return js_done(&j);
}
