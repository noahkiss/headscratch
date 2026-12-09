/* State exporter for Dominosa. See wasm/hsjson.h. */
#include "dominosa.c"
#include "hsjson.h"

/*
 * w, h, n (the highest number), completed, cheated.
 * numbers: w*h, the number in each cell.
 * partner: w*h, the other cell of the domino covering this cell, or -1.
 * edges: w*h, lines the player drew between uncovered cells: bit 1 left,
 *   2 right, 4 top, 8 bottom.
 * clash: w*h, 1 where the cell's domino has the same pair of numbers as
 *   another placed domino (upstream shows these in red).
 * placed: (n+1)*(n+1), at a*(n+1)+b for a <= b, how many placed dominoes
 *   show the pair a-b.
 */
char *hs_export_state(const game_state *s, const char *opts)
{
    int n = s->params.n, w = s->w, h = s->h, wh = w * h, i;
    int *count = snewn((n + 1) * (n + 1), int);
    struct js j;

    (void)opts;
    for (i = 0; i < (n + 1) * (n + 1); i++) count[i] = 0;
    for (i = 0; i < wh; i++)
        if (s->grid[i] > i) {
            int a = s->numbers->numbers[i], b = s->numbers->numbers[s->grid[i]];
            if (a > b) { int t = a; a = b; b = t; }
            count[a * (n + 1) + b]++;
        }

    js_init(&j);
    js_obj(&j);
    js_int(&j, "w", w);
    js_int(&j, "h", h);
    js_int(&j, "n", n);
    js_bool(&j, "completed", s->completed);
    js_bool(&j, "cheated", s->cheated);
    js_iarr(&j, "numbers", s->numbers->numbers, wh);
    js_key(&j, "partner"); js_arr(&j);
    for (i = 0; i < wh; i++) js_ival(&j, s->grid[i] == i ? -1 : s->grid[i]);
    js_end_arr(&j);
    js_key(&j, "edges"); js_arr(&j);
    for (i = 0; i < wh; i++) js_ival(&j, (s->edges[i] >> 8) & 15);
    js_end_arr(&j);
    js_key(&j, "clash"); js_arr(&j);
    for (i = 0; i < wh; i++) {
        int c = 0;
        if (s->grid[i] != i) {
            int a = s->numbers->numbers[i], b = s->numbers->numbers[s->grid[i]];
            if (a > b) { int t = a; a = b; b = t; }
            c = count[a * (n + 1) + b] > 1;
        }
        js_ival(&j, c);
    }
    js_end_arr(&j);
    js_iarr(&j, "placed", count, (n + 1) * (n + 1));
    js_end_obj(&j);
    sfree(count);
    return js_done(&j);
}
