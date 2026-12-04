# Salt model: formulas, assumptions, sources

The farm simulator uses a simplified, transparent salt-balance model from established irrigation science.
It is an **estimate**, not a measurement. Every formula and assumption is listed here so anyone can check it.

## Inputs
| Input | Unit | Meaning |
|---|---|---|
| `ECw` | dS/m | Salinity (electrical conductivity) of the irrigation water |
| crop | - | Picks the crop's salt-tolerance values (see `src/lib/crops.ts`) |
| current leaching fraction `LF` | 0-1 | Share of applied water that drains below the roots. Low = 5%, medium = 10%, high = 20% |
| starting soil salinity `ECe0` | dS/m | Soil saturation-extract EC now. If unknown, the app assumes `ECe0 = ECw` |

## Formulas
1. **Long-term (equilibrium) root-zone salinity** for a given leaching fraction (Rhoades 1974, as used in
   FAO 29):

   `ECe_eq = ECw × (1 + LF) / (5 × LF)`

2. **Leaching requirement**: the leaching fraction that keeps average root-zone salinity at the crop's
   threshold `a` (FAO 29, Ayers & Westcot 1985, eq. 7):

   `LR = ECw / (5 × a − ECw)`

   If `5 × a ≤ ECw`, or `LR > 0.5`, the water is too salty for this crop under leaching alone.

3. **Relative yield** (Maas & Hoffman 1977, FAO 29 Table 4):

   `Yield % = 100 − b × (ECe − a)` when `ECe > a`, else 100 (minimum 0)

4. **Year-by-year change** (app assumption, see below):

   `ECe(year + 1) = ECe(year) + k × (ECe_eq − ECe(year))`, with `k = 0.5`

5. **Extra water** for the recommendation, relative to current practice:

   `extra = (1 − LF_current) / (1 − LF_recommended) − 1`

6. **Blending two waters** (FAO 29 treats the salinity of a mix as close to a weighted average):

   `ECw_mix = ECw1 × (1 − f) + ECw2 × f`, where `f` is the share of the second water

7. **Smallest share of the second water** that keeps root-zone salt at the crop threshold `a` with the current
   leaching fraction (from formula 1, solved for ECw):

   `ECw_target = 5 × a × LF / (1 + LF)`, then `f = (ECw1 − ECw_target) / (ECw1 − ECw2)`

8. **Unit help**: a test report that gives total dissolved solids converts with `EC (dS/m) ≈ TDS (mg/L) / 640`
   (FAO 29). An EC in µS/cm is divided by 1000.

## Assumptions (to validate)
- `k = 0.5` per year: soil moves halfway to its long-term level each year. This sets how fast the
  animation changes, and is the main value to check against measured field data.
- The 4 depth layers in the 3D view use a fixed shape (0.6, 0.85, 1.15, 1.4 × the average), meaning salt
  increases with depth under leaching. This is for illustration; the numbers shown are the root-zone average.
- Rainfall, soil type, drainage limits and irrigation method are not modelled.

## Sources
- Ayers, R.S. & Westcot, D.W. (1985). *Water quality for agriculture.* FAO Irrigation and Drainage Paper
  29 Rev. 1. FAO, Rome.
- Maas, E.V. & Hoffman, G.J. (1977). Crop salt tolerance: current assessment. *Journal of the Irrigation and
  Drainage Division, ASCE*, 103(IR2), 115-134.
- Rhoades, J.D. (1974). Drainage for salinity control. In: *Drainage for Agriculture*, Agronomy Monograph 17.

## Validation log
_TBD: compare predictions against measured values from published field studies, one row per case._

| Study | ECw | Crop | Measured ECe | Predicted ECe | Difference |
|---|---|---|---|---|---|
