/* State exporter for Same Game. See wasm/hsjson.h. */
#include "samegame.c"
#include "hsjson.h"

/*
 * w, h, nColours: the params. score: points so far.
 * complete: every tile is gone. impossible: tiles remain but no two
 *   touching tiles share a colour (upstream's "Cannot move!").
 * tiles: per cell (y * w + x), colour 1..nColours, 0 for empty.
 * group: per cell, the index of its same-colour group (orthogonal
 *   neighbours), -1 for empty cells.
 * groups: per group, size and points (upstream's npoints) for removing
 *   it now. A group of one cannot be removed.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->params.w, h = s->params.h, n = s->n, i, k, ng = 0;
    int *group = snewn(n, int), *queue = snewn(n, int), *size = snewn(n, int);
    struct js j;

    for (i = 0; i < n; i++) group[i] = -1;
    for (i = 0; i < n; i++) {
        int head = 0, tail = 0, c = s->tiles[i] & TILE_COLMASK;
        if (!c || group[i] >= 0) continue;
        group[i] = ng;
        queue[tail++] = i;
        while (head < tail) {
            int q = queue[head++], x = q % w, y = q / w;
            int nb[4] = { x > 0 ? q - 1 : -1, x + 1 < w ? q + 1 : -1,
                          y > 0 ? q - w : -1, y + 1 < h ? q + w : -1 };
            for (k = 0; k < 4; k++) {
                int r = nb[k];
                if (r >= 0 && group[r] < 0 && (s->tiles[r] & TILE_COLMASK) == c) {
                    group[r] = ng;
                    queue[tail++] = r;
                }
            }
        }
        size[ng++] = tail;
    }

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_int(&j, "nColours", s->params.ncols);
    js_int(&j, "score", s->score);
    js_bool(&j, "complete", s->complete);
    js_bool(&j, "impossible", s->impossible);
    js_key(&j, "tiles"); js_arr(&j);
    for (i = 0; i < n; i++) js_ival(&j, s->tiles[i] & TILE_COLMASK);
    js_end_arr(&j);
    js_iarr(&j, "group", group, n);
    js_key(&j, "groups"); js_arr(&j);
    for (i = 0; i < ng; i++) {
        js_obj(&j);
        js_int(&j, "size", size[i]);
        js_int(&j, "points", npoints(&s->params, size[i]));
        js_end_obj(&j);
    }
    js_end_arr(&j);
    js_end_obj(&j);

    sfree(group);
    sfree(queue);
    sfree(size);
    return js_done(&j);
}
