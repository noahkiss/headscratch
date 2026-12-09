/* State exporter for Palisade. See wasm/hsjson.h. */
#include "palisade.c"
#include "hsjson.h"

/*
 * w, h, k (region size), completed, cheated.
 * clues: w*h, the clue in each cell (0-4), or -1.
 * borders: w*h. Bits 0-3 are walls on the cell's up, right, down and
 *   left sides (U=1 R=2 D=4 L=8). Bits 4-7 are the same sides marked
 *   "no wall". The outer frame is always a wall.
 * errors: w*h. Bits 0-3: sides upstream draws as errors (a region too
 *   big or too small, or a wall inside one region). Bit 4 (16): the
 *   clue counts too many walls, or too many "no wall" marks.
 * closed: w*h, 1 where the cell's walls close a region of exactly k cells.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->shared->params.w, h = s->shared->params.h, wh = w * h;
    int k = s->shared->params.k, r, c, i, dir;
    DSF *black = dsf_new(wh), *yellow = dsf_new(wh);
    struct js j;

    (void)opts;
    build_dsf(w, h, s->borders, black, true);
    build_dsf(w, h, s->borders, yellow, false);

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_int(&j, "k", k);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "cheated", s->cheated);
    js_key(&j, "clues"); js_arr(&j);
    for (i = 0; i < wh; i++) js_ival(&j, s->shared->clues[i] == EMPTY ? -1 : s->shared->clues[i]);
    js_end_arr(&j);
    js_key(&j, "borders"); js_arr(&j);
    for (i = 0; i < wh; i++) js_ival(&j, s->borders[i] & 0xFF);
    js_end_arr(&j);

    /* The same tests as game_redraw, without the cursor and preferences. */
    js_key(&j, "errors"); js_arr(&j);
    for (r = 0; r < h; ++r)
        for (c = 0; c < w; ++c) {
            int clue = s->shared->clues[r * w + c], flags = 0;
            i = r * w + c;
            int on = bitcount[s->borders[i] & BORDER_MASK];
            int off = bitcount[(s->borders[i] >> 4) & BORDER_MASK];
            if (clue != EMPTY && (on > clue || clue > 4 - off)) flags |= 16;
            for (dir = 0; dir < 4; ++dir) {
                int rr = r + dy[dir], cc = c + dx[dir], ii = rr * w + cc;
                if (OUT_OF_BOUNDS(cc, rr, w, h)) continue;
                if (((dsf_size(yellow, i) > k || dsf_size(yellow, ii) > k) &&
                     dsf_canonify(yellow, i) != dsf_canonify(yellow, ii)) ||
                    ((dsf_size(black, i) < k || dsf_size(black, ii) < k) &&
                     dsf_canonify(black, i) != dsf_canonify(black, ii)) ||
                    ((s->borders[i] & BORDER(dir)) &&
                     (dsf_canonify(yellow, i) == dsf_canonify(yellow, ii) ||
                      (dsf_size(black, i) <= k &&
                       dsf_canonify(black, i) == dsf_canonify(black, ii)))))
                    flags |= BORDER(dir);
            }
            js_ival(&j, flags);
        }
    js_end_arr(&j);
    js_key(&j, "closed"); js_arr(&j);
    for (i = 0; i < wh; i++) js_ival(&j, dsf_size(black, i) == k ? 1 : 0);
    js_end_arr(&j);
    js_end_obj(&j);

    dsf_free(black);
    dsf_free(yellow);
    return js_done(&j);
}
