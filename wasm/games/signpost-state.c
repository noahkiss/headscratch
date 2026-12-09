/* State exporter for Signpost. See wasm/hsjson.h. */
#include "signpost.c"
#include "hsjson.h"

/*
 * n: number of cells (w * h); the chain runs 1..n.
 * dirs: per cell, the arrow direction, 0 = N then clockwise in eighths
 *   (N NE E SE S SW W NW). The cell holding n has no arrow (a star).
 * nums: upstream's number per cell. 0 is blank; 1..n a real number;
 *   above n a lettered chain with no fixed number (set * (n+1) + offset).
 * set: per cell, num / (n+1): 0 for real numbers, else the chain's
 *   letter group (1 = "a", 2 = "b", ...), for colouring.
 * labels: per cell, the text upstream draws ("" for an empty cell):
 *   "5", "a", "a+2", "0" for a mislinked cell.
 * fixed: 1 where the number is a given clue.
 * errors: 1 where upstream marks the cell in error.
 * next, prev: the linked cell index in each direction, or -1.
 * targets: per cell, the cells it may link to now (upstream's
 *   isvalidmove), as an array of indices.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->w, h = s->h, n = s->n, i, t;
    struct js j;
    char buf[32];

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_int(&j, "n", n);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "usedSolve", s->used_solve);
    js_bool(&j, "impossible", s->impossible);
    js_iarr(&j, "dirs", s->dirs, n);
    js_iarr(&j, "nums", s->nums, n);
    js_key(&j, "set"); js_arr(&j);
    for (i = 0; i < n; i++) js_ival(&j, s->nums[i] <= 0 ? 0 : s->nums[i] / (n + 1));
    js_end_arr(&j);
    js_key(&j, "labels"); js_arr(&j);
    for (i = 0; i < n; i++) {
        int num = s->nums[i];
        int set = num <= 0 ? 0 : num / (n + 1);
        if (num == 0 && s->next[i] == -1 && s->prev[i] == -1) {
            js_strval(&j, "");
        } else if (set == 0) {
            sprintf(buf, "%d", num);
            js_strval(&j, buf);
        } else {
            /* Upstream's lettering: base-26 letters, then "+offset". */
            char *p = buf + sizeof(buf) - 1;
            int off = num % (n + 1), k;
            char tail[16];
            *p = '\0';
            tail[0] = '\0';
            if (off) sprintf(tail, "+%d", off);
            do { set--; *--p = (char)((set % 26) + 'a'); set /= 26; } while (set);
            k = (int)strlen(p);
            memmove(buf, p, k + 1);
            strcat(buf, tail);
            js_strval(&j, buf);
        }
    }
    js_end_arr(&j);
    js_key(&j, "fixed"); js_arr(&j);
    for (i = 0; i < n; i++) js_ival(&j, (s->flags[i] & FLAG_IMMUTABLE) ? 1 : 0);
    js_end_arr(&j);
    js_key(&j, "errors"); js_arr(&j);
    for (i = 0; i < n; i++)
        js_ival(&j, (s->impossible || s->nums[i] < 0 || (s->flags[i] & FLAG_ERROR)) ? 1 : 0);
    js_end_arr(&j);
    js_iarr(&j, "next", s->next, n);
    js_iarr(&j, "prev", s->prev, n);
    js_key(&j, "targets"); js_arr(&j);
    for (i = 0; i < n; i++) {
        js_arr(&j);
        for (t = 0; t < n; t++)
            if (isvalidmove(s, false, i % w, i / w, t % w, t / w)) js_ival(&j, t);
        js_end_arr(&j);
    }
    js_end_arr(&j);
    js_end_obj(&j);
    (void)h; (void)opts;
    return js_done(&j);
}
