/* State exporter for Filling. See wasm/hsjson.h. */
#include "filling.c"
#include "hsjson.h"

/*
 * w, h: grid size.
 * board: per-cell digit, 0 when empty. clue: 1 for given digits.
 * size: per-cell size of the region of equal digits the cell is in.
 * shade: per cell, as upstream's draw_grid shades it:
 *   1 the region is exactly as big as its digit (correct);
 *   2 the region is too big, or too small with no empty cell next to it;
 *   0 otherwise (empty, or still growing).
 * border: per cell, upstream's region borders: bit 1 on the right side,
 *   bit 2 on the bottom side.
 * completed, cheated: upstream's flags.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    const int w = s->shared->params.w, h = s->shared->params.h, sz = w * h;
    DSF *dsf = make_dsf(NULL, s->board, w, h);
    int *border = snewn(sz, int), *shade = snewn(sz, int);
    int x, y, i;
    struct js j;

    /* Borders, as in draw_grid. */
    for (i = 0; i < sz; i++) border[i] = 0;
    for (y = 0; y < h; y++)
        for (x = 0; x < w; x++) {
            int ddx;
            for (ddx = 0; ddx <= 1; ddx++) {
                int ddy = 1 - ddx, v1, v2, s1, s2;
                bool b = false;
                if (x + ddx >= w || y + ddy >= h) continue;
                v1 = s->board[y*w+x];
                v2 = s->board[(y+ddy)*w+(x+ddx)];
                s1 = dsf_size(dsf, y*w+x);
                s2 = dsf_size(dsf, (y+ddy)*w+(x+ddx));
                if (v1 != v2) {
                    if (v1 && v2) b = true;
                    if (v1 && s1 >= v1) b = true;
                    if (v2 && s2 >= v2) b = true;
                }
                if (b) border[y*w+x] |= (ddx ? 1 : 2);
            }
        }

    /* Background shading, as in draw_grid. */
    for (i = 0; i < sz; i++) {
        int v = s->board[i], size = dsf_size(dsf, i);
        shade[i] = 0;
        if (!v) continue;
        if (size == v) shade[i] = 1;
        else if (size > v) shade[i] = 2;
        else {
            int rt = dsf_canonify(dsf, i), jj, k;
            bool open = false;
            for (jj = 0; jj < sz && !open; ++jj) {
                if (dsf_canonify(dsf, jj) != rt) continue;
                for (k = 0; k < 4; ++k) {
                    const int xx = jj % w + dx[k], yy = jj / w + dy[k];
                    if (xx >= 0 && xx < w && yy >= 0 && yy < h &&
                        s->board[yy*w + xx] == EMPTY) {
                        open = true;
                        break;
                    }
                }
            }
            if (!open) shade[i] = 2;
        }
    }

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "cheated", s->cheated);
    js_iarr(&j, "board", s->board, sz);
    js_key(&j, "clue"); js_arr(&j);
    for (i = 0; i < sz; i++) js_ival(&j, s->shared->clues[i] ? 1 : 0);
    js_end_arr(&j);
    js_key(&j, "size"); js_arr(&j);
    for (i = 0; i < sz; i++) js_ival(&j, dsf_size(dsf, i));
    js_end_arr(&j);
    js_iarr(&j, "shade", shade, sz);
    js_iarr(&j, "border", border, sz);
    js_end_obj(&j);

    dsf_free(dsf);
    sfree(border);
    sfree(shade);
    return js_done(&j);
}
