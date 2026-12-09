/* State exporter for Pattern. See wasm/hsjson.h. */
#include "pattern.c"
#include "hsjson.h"

/* True when the filled runs in line i (unknowns count as gaps) equal its clue. */
static bool hs_line_done(const game_state *s, int i)
{
    int w = s->common->w, h = s->common->h;
    int start = i < w ? i : (i - w) * w, step = i < w ? w : 1, len = i < w ? h : w;
    int *clue = s->common->rowdata + s->common->rowsize * i, nclue = s->common->rowlen[i];
    int k = 0, p = 0;
    while (p < len) {
        int run = 0;
        while (p < len && s->grid[start + p * step] == GRID_FULL) { run++; p++; }
        if (run) {
            if (k >= nclue || clue[k] != run) return false;
            k++;
        }
        p++;
    }
    return k == nclue;
}

/*
 * grid: per cell, 0 empty (dotted), 1 full, 2 unknown.
 * fixed: 1 where the description gave the cell; moves leave it alone.
 * cols, rows: the clue runs for each column and each row.
 * colErr, rowErr: 1 where upstream's error check flags that clue.
 * colDone, rowDone: 1 where the line's filled runs already match the clue.
 * completed: upstream's solved flag; cheated: the solver filled it in.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int w = s->common->w, h = s->common->h, i, k;
    struct js j;

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "cheated", s->cheated);
    js_iarr(&j, "grid", s->grid, w * h);
    js_iarr(&j, "fixed", s->common->immutable, w * h);
    js_key(&j, "cols"); js_arr(&j);
    for (i = 0; i < w; i++) {
        js_arr(&j);
        for (k = 0; k < s->common->rowlen[i]; k++)
            js_ival(&j, s->common->rowdata[s->common->rowsize * i + k]);
        js_end_arr(&j);
    }
    js_end_arr(&j);
    js_key(&j, "rows"); js_arr(&j);
    for (i = w; i < w + h; i++) {
        js_arr(&j);
        for (k = 0; k < s->common->rowlen[i]; k++)
            js_ival(&j, s->common->rowdata[s->common->rowsize * i + k]);
        js_end_arr(&j);
    }
    js_end_arr(&j);
    js_key(&j, "colErr"); js_arr(&j);
    for (i = 0; i < w; i++) js_ival(&j, check_errors(s, i) ? 1 : 0);
    js_end_arr(&j);
    js_key(&j, "rowErr"); js_arr(&j);
    for (i = w; i < w + h; i++) js_ival(&j, check_errors(s, i) ? 1 : 0);
    js_end_arr(&j);
    js_key(&j, "colDone"); js_arr(&j);
    for (i = 0; i < w; i++) js_ival(&j, hs_line_done(s, i) ? 1 : 0);
    js_end_arr(&j);
    js_key(&j, "rowDone"); js_arr(&j);
    for (i = w; i < w + h; i++) js_ival(&j, hs_line_done(s, i) ? 1 : 0);
    js_end_arr(&j);
    js_end_obj(&j);
    (void)opts;
    return js_done(&j);
}
