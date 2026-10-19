# Size guides: research and recommendations

Prepared for House of Nabl (Lagos): S–XL tops, jeans in waist 28–34, belts in S/M/L, and one-size scarves, ties and caps.
Researched 2026-10-19. All numbers come from the owners' own pages. Brand sites change often, so re-check before publishing.

## Summary of recommendations

1. **Put a "Size guide" link right next to the size selector on every product page**, and open it in a drawer or modal. Keep a global page (footer link) as well. Baymard practice #7 ([B1]). Browser Back should close the guide and leave the shopper on the product page (Baymard #8 [B1]).
2. **Open the guide on the product's own category**, with tabs for Tops, Jeans, Belts and Accessories. Don't show one generic table (Baymard #6 [B1], NN/g [N1]).
3. **Show both cm and in.** Use a two-state toggle, defaulting to cm since Nigeria is metric, and remember the choice. Baymard #3 [B1]. NN/g recommends a toggle [N1]. Arket and Aimé Leon Dore both have one [A1][ALD1].
4. **Label every table as body or garment measurements.** Use body ranges for size selection ([N1]; ISO 8559 bases size designation on body measurements [I1][I2]). Add per-product garment measurements (chest width, length, sleeve, inseam) for fit nuance [N1][OL1][ALD1].
5. **Add a "How to measure" block with a simple diagram** covering chest, waist, neck, arm, hip and inseam (Baymard #5 [B1], NN/g [N1]).
6. **Put a one-line fit note on each product page and in the guide**, e.g. "Relaxed fit. Size down for a closer fit." Our Legacy ([OL1]) and ALD ([ALD1]) both do this. Also show the model's height and size (Baymard #10 [B1], NN/g [N1]).
7. **Include a small UK/EU/US conversion row** for tops and jeans (Baymard #4 [B1]). Note that brands disagree on EU numerics (see §3).
8. **Mobile tables:** use real `<table>` markup with `<caption>`, `th scope="col"` and `th scope="row"` [W2]. Put the table in its own horizontal-scroll container with a sticky first column (size) and a visible cut-off or shadow cue [N2][W1]. With only 4 sizes × 3–4 measures, you can usually avoid horizontal scrolling by transposing the table (sizes as rows), which NN/g favours [N1].
9. **Put a "Still unsure? Message us" link inside the guide**, pointing to WhatsApp or email (Baymard #9 [B1]).
10. **Adopt the consolidated chart in §2.4** as Nabl's body-measurement chart. It is a recommendation derived from COS, Arket and Levi's, not a standard. Then add garment measurements per product.
11. **For native wear, follow §4.5.** Use the same body chest bands as §2.4, publish finished-garment measurements for each size (chest, shoulder, top length, sleeve), sell the agbada robe as one size in three lengths, and offer made-to-measure with a fixed list of measurements.

---

## 1. UX research (Baymard, NN/g, W3C)

### Baymard Institute: "Apparel size information" [B1]
- 83% of desktop and 87% of mobile apparel sites fail to give sufficient sizing information.
- Baymard's 10 practices:
  1. Conventional sizes (S/M/L) or conversions to them.
  2. Numeric sizes where relevant.
  3. **Inches and centimetres.**
  4. International conversions.
  5. **Instructions for taking measurements.** Baymard recommends text plus a "human model" image.
  6. **Match size info to the product type.** A generic chart can be "worse than nothing".
  7. **A prominent size-guide link near the size selectors.** Some test users missed a link buried in a separate "Size info & fit" tab.
  8. Back button closes the guide.
  9. Customer-service link inside the guide.
  10. **The model's measurements and worn size.**
- **Fit notes:** Baymard cites, as a positive example, a participant who valued a note that a style "runs half a size small". It is not one of the 10 practices.
- **Body vs garment:** The article doesn't explicitly distinguish them.
- **Example gallery:** Baymard has an annotated gallery of size guides [B2].

### NN/g: "Size Guides and Product Measurements for International Shoppers" (Feifei Liu, 2022) [N1]
- Show local sizes on the product page and in the cart, so shoppers don't have to open a popup to translate sizes.
- Use **brand- and item-specific charts**, not one generic chart.
- **Body dimensions per size, shown as ranges** (e.g. 32–34), help shoppers match their own measurements.
- **Product (garment) measurements are a supplement.** They help shoppers who want an oversized or fitted look, have atypical proportions, or want to sanity-check a conversion. NN/g recommends giving them for **every size**, not only the size the model wears.
- **Explain how each measurement was taken**, ideally with a diagram. NN/g's example is a shoe chart that didn't say whether length was inner or outer.
- **Let users switch between inches and cm.**
- **On mobile, avoid side-to-side scrolling.** Let users hide irrelevant size-system columns.
- Show the model's measurements and worn size.

### NN/g: "Mobile Tables" (Amy Schade, 2017) [N2]
- Keep text legible without zooming.
- Keep column headers visible on long tables.
- **Lock the leftmost column** when horizontal scrolling is needed.
- **Signal horizontal scroll** with arrows or a cut-off column. Dots are easy to miss.
- Treat landscape rotation as a last resort.
- Let users filter or choose a subset of the data. Group attributes in accordions.

### W3C (accessibility)
- **WCAG 2.2 Reflow (1.4.10)** exempts content that needs two-dimensional layout, such as data tables [W1]. Two conditions apply:
  - Scope the scrolling to the table's own container, not the page.
  - Make sure sticky elements don't hide the element with keyboard focus.
- **WAI Tables tutorial** [W2]:
  - Use `<th>` for both the header row and the first column.
  - Put `scope="col"` on column headers and `scope="row"` on row headers.
  - Add a `<caption>`, e.g. "Tops: body measurements (cm)".
- These additions are mine, not from a single source:
  - Give the scroll container `tabindex="0"` and an accessible name so keyboard users can scroll it.
  - Announce unit changes from the toggle via the caption text.

### Applying this to Nabl's guide
- Drawer from the product page → category tabs (preselected) → cm/in toggle → fit note → body table → "How to measure" with diagram → this product's garment measurements → model info → contact link.
- Transpose for mobile: one row per size, at most 4–5 columns.
  - Tops: Size | Chest | Waist | Neck | Arm.
  - Jeans: Size | Waist | Hip.
- Show inseam as a separate note. Then no horizontal scroll is needed at 360 px.

---

## 2. Men's body-measurement ranges

### 2.1 Tops (body measurements)

| Size | COS chest / waist / arm / neck, cm [C1] | Arket chest / waist, cm [A1] | Levi's chest / waist / neck, in [L1] |
|---|---|---|---|
| S | 86–94 / 74–82 / 62–63 / 36–37 | 88–92 / 76–80 | 35–37 / 29–31 / 15–15.25 |
| M | 94–102 / 82–90 / 63–64 / 38–39 | 96–100 / 84–88 | 38–40 / 32–34 / 15.4–15.75 |
| L | 102–110 / 90–98.5 / 64–65 / 40–41 | 104–108 / 92–96 | 41–43 / 35–37 / 16.1–16.5 |
| XL | 110–118 / 98.5–107.5 / 65–65.5 / 42–43 | 112–116 / 100–104 | 44–46 / 38–40 / 16.9–17.25 |

Notes on these sources:
- **Arket's shirt collar sizes** (UK, inches) are S 14½–15, M 15¼–15¾, L 16–16½ and XL 17–17½ [A1].
- **Arket's chest bands have gaps** between sizes (S tops out at 92 cm, M starts at 96 cm). COS's bands are contiguous.
- **Where they disagree:**
  - COS sits about 2 cm smaller than Arket at each size.
  - Levi's chest in cm (S ≈ 89–94, M ≈ 97–102) sits between the two.
  - Levi's waists are about 4–5 cm smaller than Arket's.
  - Neck: COS S = 36–37 cm, while Arket and Levi's S ≈ 37–39 cm.
- **COS data source:** the COS figures come from the men's size-guide fragment on ae.cos.com, which is COS's UAE storefront. The main cos.com pages blocked automated access, and the en-us page's men's table didn't load. It is a COS chart, but regional COS sites may differ.
- **Uniqlo:** blocked automated access, so it is not used.

### 2.2 Jeans, waist 28–34 (body measurements)

| Size | Levi's waist / seat, in [L1] | Levi's help-centre waist / hips, in [L2] | Arket waist / hip, cm [A1] |
|---|---|---|---|
| 28 | 28.5–29 / 34.5–35 | 28–29 / 34–35 | 73.5 / 89.5 |
| 29 | 29.5–30 / 35.5–36 | – | 76 / 92 |
| 30 | 30.5–31 / 36.5–37 | 30–31 / 36–37 | 78.5 / 94.5 |
| 31 | 31.5–32 / 37.5–38 | – | 81 / 97 |
| 32 | 32.5–33 / 38.5–39 | 32–33 / 38–39 | 83.5 / 99.5 |
| 33 | 33.5–34 / 39.5–40 | – | 86 / 102 |
| 34 | 34.5–35 / 40.5–41 | 34–35 / 40–41 | 88.5 / 104.5 |

**Inseam** (Levi's [L1], by height):
- 30 in: 5'6"–5'8" (≈168–173 cm)
- 32 in: 5'8"–6' (≈173–183 cm)
- 34 in: 6'–6'4" (≈183–193 cm)

Arket gives trouser inside-leg body ranges of 81–85 cm across S–XL [A1]. COS gives 81–85.5 cm [C1].

**Where they disagree:**
- **Levi's contradicts itself.** Its main chart says a 28 fits a 28.5–29 in waist; its help centre says 28–29 in.
- **Arket's jeans run about 0.5 in tighter than Levi's.** Its size-32 waist of 83.5 cm ≈ 32.9 in.
- **A.P.C. publishes a men's jeans table with no body/garment label** [APC1]. Its size 32 has a "waist 34.4 in", which is presumably a garment measurement.
- **Arket's fit-specific jeans tables are labelled "Body measurement"** but list garment dimensions (waistband, seat, leg opening, side seam) [A1]. This is a cautionary example of the labelling problem Baymard and NN/g warn about.

### 2.3 Belts S/M/L

| Size | COS waist / high hip, cm [C1] | Arket "Length", cm [A1] |
|---|---|---|
| S | 74–82 / 79.5–86.5 | 84.5 |
| M | 82–90 / 86.5–93.5 | 92 |
| L | 90–98.5 / 93.5–101 | 99.5 |

- **COS sizes belts by body waist.** Arket gives a single "length" without defining where it is measured. Expect buckle to a hole, but Arket doesn't say which.
- **Levi's US guide has a "Men's Belts" tab**, but no men's table could be extracted from it [L1].
- **Common rule of thumb:** "belt = trouser size + 2 in". It appears only on secondary sites, so it is not relied on here.

### 2.4 Recommended consolidated chart for House of Nabl

*This is a recommendation derived from COS [C1], Arket [A1] and Levi's [L1][L2]. It is not a published standard.*

Method:
- Use contiguous 8 cm chest and waist bands, as COS does, centred between COS and Arket.
- Take neck from the Arket/Levi's consensus and arm length from COS.
- Inch values are converted and rounded to the nearest 0.25 or 0.5 in.

**Tops (shirts, tees, polos, knitwear, outerwear): body measurements**

| Size | Chest | Waist | Neck | Arm length* |
|---|---|---|---|---|
| S | 88–96 cm / 34.5–37.75 in | 76–84 cm / 30–33 in | 37–38 cm / 14.5–15 in | 63 cm / 24.75 in |
| M | 96–104 cm / 37.75–41 in | 84–92 cm / 33–36.25 in | 39–40 cm / 15.25–15.75 in | 64 cm / 25.25 in |
| L | 104–112 cm / 41–44 in | 92–100 cm / 36.25–39.25 in | 41–42 cm / 16–16.5 in | 65 cm / 25.5 in |
| XL | 112–120 cm / 44–47.25 in | 100–108 cm / 39.25–42.5 in | 43–44 cm / 17–17.25 in | 66 cm / 26 in |

\*COS calls this "arm length" but doesn't define it. Specify it in the how-to-measure section, e.g. shoulder point to wrist with the arm slightly bent. Outerwear and knitwear should also carry per-product garment measurements, since ease varies by cut.

**Jeans (waist 28–34): body measurements**

| Size | Waist | Hip (fullest) |
|---|---|---|
| 28 | 71–74 cm / 28–29 in | 88–90 cm / 34.5–35.5 in |
| 29 | 74–76.5 cm / 29–30 in | 90.5–92.5 cm / 35.5–36.5 in |
| 30 | 76.5–79 cm / 30–31 in | 93–95 cm / 36.5–37.5 in |
| 31 | 79–81.5 cm / 31–32 in | 95.5–97.5 cm / 37.5–38.5 in |
| 32 | 81.5–84 cm / 32–33 in | 98–100 cm / 38.5–39.5 in |
| 33 | 84–86.5 cm / 33–34 in | 100.5–102.5 cm / 39.5–40.5 in |
| 34 | 86.5–89 cm / 34–35 in | 103–105 cm / 40.5–41.5 in |

- **Inseam:** if you stock one length, state the garment inseam per product (e.g. 32 in / 81 cm) with the Levi's height guidance: 30 in ≈ 168–173 cm tall, 32 in ≈ 173–183 cm, 34 in ≈ 183–193 cm. If you stock several, use those three.
- **Add garment measurements per style:** waistband, front rise, thigh, leg opening and inseam.

**Belts**

| Size | Fits body waist | ≈ Nabl jeans size | Suggested buckle-to-centre-hole length (garment) |
|---|---|---|---|
| S | 74–82 cm / 29–32 in | 28–31 | 78 cm / 30.75 in |
| M | 82–90 cm / 32–35.5 in | 32–34 | 86 cm / 34 in |
| L | 90–98 cm / 35.5–38.5 in | 35+ (or worn over heavier trousers) | 94 cm / 37 in |

- **Waist bands** follow COS [C1].
- **The jeans mapping is my derivation** from the jeans chart above.
- **Centre-hole lengths are a proposal.** With 5 holes at about 2.5 cm spacing, each belt adjusts ±5 cm around its centre hole, which covers each 8 cm band. Measure your own belts and publish the real figure.

**One-size accessories:** publish garment dimensions instead of a size.
- **Scarves:** length × width.
- **Ties:** length and blade width.
- **Caps:** adjustable head-circumference range, e.g. "fits 56–60 cm". COS and Arket hat sizes are S 56, M 58, L 60 and XL 62 cm head circumference [C1][A1].

---

## 3. How minimalist premium brands structure size guides

| Brand | Where | Category tabs | Units | How to measure | Fit advice | Conversions |
|---|---|---|---|---|---|---|
| COS [C1][C2] | Global customer-service page with Gender and Garment dropdowns; product pages also embed the guide | Yes: Tops/Shirts/Jackets, Trousers/Jeans, Shoes, Hats, Belts, etc. | cm in the fetched chart | Linked "How to measure" fragments | Separate Fit Guide pages (not fetched in detail) | UK (e.g. 38R–40R) and EUR (48–50) per size |
| Arket [A1] | Global page with a gender tab (Men/Women/Children…) and one section per category | Yes: Shirts, Tops, Trousers, Jeans (+ per-fit tables), Belts, Hats, Gloves, Swimwear | **CM / Inches toggle per table** | Expandable "How to measure" per category (e.g. "Chest – Measure around the fullest part of the chest.") | Separate per-fit jeans tables (Slim/Loose/Relaxed/Regular) | EUR and UK; UK collar for shirts; shoes EU/UK/US |
| Our Legacy [OL1] | **Product page only**: a "View size guide" modal next to the size buttons (a site-wide /size-guide URL returned 404) | No, per product | cm only | One line: "measurements are taken across the garment in cm while laid flat" | **Per-product fit note**, e.g. "slightly oversized with a cropped fit. Please size up one size for a more regular fit." Model: 188 cm wearing 48 | Uses EU numerics (44–54) as its only sizing; no letter sizes |
| Aimé Leon Dore [ALD1] | **Product page** "Sizing" panel (a site-wide /pages/size-guide returned 404) | No, per product | **CM / IN / INTL toggle** | "How to measure" link in the panel | Fit in product details ("Regular fit"); "Model is 6'2" wearing a size M" | INTL tab: Universal / US-UK / EU / JP (S = 38 / 48 / 2) |
| A.P.C. [APC1] | Global page with **Women/Men tabs** and Clothing/Shoes sub-tabs | Men: Shirts-Sweaters-T-shirts-Outerwear; Suit blazers; Jeans | Inches only on the US site | None on the page | Linked "denim fit guide" pages | Letter sizes ↔ suit numerics (44–54); jeans waist/rise/inseam table (unlabelled as body or garment) |

**Where the brands disagree on international conversions:**
- COS, Arket and Levi's map S = EU 44–46 and M = EU 48–50.
- ALD maps S = EU 48 and M = EU 50, about one size apart from the others.
- Our Legacy uses EU numerics directly.
- Nabl should state its own mapping once and not imply a universal standard:
  - Recommended: S = EU 46 / UK 36, M = EU 48–50 / UK 38–40, L = EU 52 / UK 42, XL = EU 54–56 / UK 44–46 (chest in inches).
  - This follows the COS, Arket and Levi's majority.

**Patterns worth copying for Nabl:**
- The Arket structure: category sections, a per-table unit toggle, and expandable how-to-measure.
- The Our Legacy / ALD product-level layer: garment measurements, a one-line fit note with sizing advice, and model height and size.

**Pages that could not be fetched:**
- cos.com/en-gb and the cos.com jeans page returned 403 or "Access Denied". The en-us page loaded, but its men's tables did not render for extraction.
- uniqlo.com blocked automated access.
- Levi's men's belt table didn't render.
- Our Legacy and ALD have no site-wide guide pages; both returned 404.

---

## 4. Nigerian native wear

Researched 2026-10-19 using web search and page fetches only. Units are as the sources publish them. The cm figures in brackets are my conversions (× 2.54, rounded to the nearest cm).

**Coverage caveat: no Lagos premium designer label I tried had a native-wear size chart I could retrieve.**
- **Mai Atafo (ATAFO):** connection reset.
- **Emmy Kasbit:** 404 at /pages/size-guide.
- **Ugo Monye, Kosibah, Deola Sagoe, Tokyo James, Lagos Space Programme:** no size guide turned up in search.
- **Orange Culture:** sells through Industrie Africa. Those product pages give fit notes and model size, and the size guide is behind a link that was not captured.
- **Wole Lagos:** the domain I tried did not resolve.

So the numeric evidence comes from:
- smaller Nigerian or Nigeria-linked native-wear sellers (Deji & Kola, and Afrikrea shops shipping from Nigeria);
- diaspora native-wear brands (MensKaftan, Afrikan Attire, Baale, David Scott, Dye Lab);
- one kufi specialist (Celebrate Mercy).

Treat all of it as market practice, not a standard.

### 4.1 What native-wear guides measure, and body vs garment

| Garment | Measurements published or requested | Body or garment? |
|---|---|---|
| **Agbada (outer robe)** | Usually **none per size**. Dye Lab sells it "one size fits all" and varies only **length**: short 55 in, regular 59 in, long 61.5 in. Width runs 40.5–44 in depending on fabric width [DL1]. Afrikan Attire and Deji & Kola publish charts for the inner tunic and trousers only, with no robe row [AA1][DK2]. One ANKA/Afrikrea listing reportedly gives S/M/L robe shoulder and length (see 4.2); I could not verify it directly [ANK1]. | Garment (length and width) |
| **Agbada inner top / senator / kaftan top** | Neck, shoulder, chest, stomach, top ("body") length, sleeve length (long and short), round sleeve (bicep) [DK1][AA1]. Baale gives back (shoulder), "body" (chest) and length only [BA1]. | **Mostly unlabelled.** The values exceed typical body measurements at each size (e.g. Afrikan Attire M chest 47 in vs a body chest of about 38–40 in), so they are almost certainly **finished garment** measurements. David Scott's how-to-measure text implies body measurements [DS1]. |
| **Buba (top)** | Same points as the kaftan top. Fayemz lists a separate "buba top length" in its measurement legend [FZ1]. | Unlabelled |
| **Sokoto / native trousers** | Waist, hip, thigh, knee, "lap" (thigh), ankle / trouser bottom, inside leg, trouser length (outseam) [DK1][AA1][BA1][DS1]. Baale notes that "Pant waists comes with an elastic fastener at the back" [BA1]. | Garment (ankle, lap and outseam are finished-garment points) |
| **Dashiki** | Generic marketplace charts give chest only. I found no dashiki-specific chart from a named brand. D'IYANU's chart is a script-rendered page that did not come through (see 4.6). | – |
| **Generic marketplace guide** (Afrikrea, used by Nigerian shops) | Chest + neckband (tops); waist (trousers) [AFK1][AFK2] | **Body**. The guide tells shoppers to measure themselves (collar, chest, waist, hip, crotch-to-ankle) [AFK1]. |

**Takeaway:** native-wear sellers mostly publish **garment** charts without labelling them. The one body chart (Afrikrea's) is a generic Western shirt and trouser chart. Nobody I found publishes both. This is the same labelling gap Baymard and NN/g warn about (§1).

### 4.2 Charts found

**Afrikrea general size guide: body measurements, used by Nigeria-based shops** [AFK1][AFK2]

| Size | Chest in (cm) | Neckband in (cm) | Trouser waist in (cm) |
|---|---|---|---|
| S | 36–38 (91–96) | 15 (38) | 30–32 (76–81) |
| M | 38–40 (96–101) | 16 (41) | 32–34 (81–86) |
| L | 40–42 (101–106) | 17 (43) | 34–36 (86–91) |
| XL | 42–44 (106–111) | 17.5 (44) | 36–38 (91–96) |
| XXL | 44–46 (111–116) | 18 (46) | 38–40 (96–101) |

- Trouser lengths are given as Short 30 in (76 cm), Standard 32 in (81 cm) and Long 34 in (86 cm) [AFK1].
- The khaki senator listing offers XXS–6XL, but the tops chart stops at 3XL [AFK1].

**MensKaftan, ready-to-wear (made-to-measure brand "since 2010")** [MK1]
- The page has an inches/cm toggle, and the extracted values are clearly inches. It doesn't say body or garment.

| Size | Chest | Collar | Trouser waist | Trouser outseam | Cap head circ. |
|---|---|---|---|---|---|
| S | 38–40 (97–102) | 15 (38) | 30 (76) | 39 (99) | 22 (56) |
| M | 40–42 (102–107) | 15.5 (39) | 32 (81) | 41 (104) | 22.5 (57) |
| L | 42–44 (107–112) | 16 (41) | 34 (86) | 42 (107) | 23 (58) |
| XL | 44–46 (112–117) | 16.5 (42) | 36 (91) | 42 (107) | 23.5 (60) |
| XXL | 46–48 (117–122) | 17 (43) | 38 (97) | 42 (107) | 24 (61) |

- Also has XS (chest 36–38) and XXXL (chest 48–50, cap 24.5 in / 62 cm).

**Deji & Kola, senator kaftan and agbada sets: unlabelled values, almost certainly inches, garment** [DK1][DK2]
- Same chart on both pages.
- WhatsApp contact uses +234. The page doesn't state a location.

| Size | Neck | Shoulder | Sleeve | Chest | Stomach | Body length | Waist | Lap | Trouser length |
|---|---|---|---|---|---|---|---|---|---|
| S | 15 (38) | 17 (43) | 24 (61) | 41 (104) | 40 (102) | 34 (86) | 33 (84) | 25 (64) | 40 (102) |
| M | 16 (41) | 19 (48) | 25.5 (65) | 44 (112) | 43 (109) | 35 (89) | 37 (94) | 26.5 (67) | 40 (102) |
| L | 17 (43) | 20 (51) | 26 (66) | 46 (117) | 45 (114) | 35 (89) | 40 (102) | 30 (76) | 42 (107) |
| XL | 18 (46) | 21 (53) | 26 (66) | 50 (127) | 49 (124) | 35 (89) | 45 (114) | 33 (84) | 42 (107) |
| XXL | 21 (53) | 23 (58) | 27 (69) | 58 (147) | 57 (145) | 38 (97) | 49 (124) | 37 (94) | 42 (107) |
| MT (Medium Tall) | 16 (41) | 19 (48) | 29 (74) | 44 (112) | 43 (109) | 40 (102) | 38 (97) | 28 (71) | 43 (109) |

- The **Medium Tall** size keeps M girths and adds about 5 in (13 cm) to top length, 3.5 in to sleeve and 1 in to trouser length. A useful pattern.

**Afrikan Attire, 3-piece agbada: inches, inner tunic + pants, garment** [AA1]
- The listing says orders ship "based strictly on the standard measurements provided in the size chart", and that the photographed outfit was custom-altered.

| Size | Shoulder | Chest | Stomach | Neck | Long sleeve | Round sleeve | Top length | Pant waist | Pant hip | Thigh | Knee | Ankle | Pant length |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S | 18 (46) | 44 (112) | 41 | 16.5 | 24 (61) | 14 (36) | 33–36 (84–91) | 32 (81) | 41 (104) | 25 (64) | 17 | 14 (36) | 43 (109) |
| M | 19 (48) | 47 (119) | 44 | 17 | 25 (64) | 15 (38) | 35–37 (89–94) | 34 (86) | 44 (112) | 27 (69) | 19 | 15 (38) | 43 (109) |
| L | 20 (51) | 50 (127) | 49 | 17.5–18 | 26 (66) | 16 (41) | 35–38 (89–97) | 37 (94) | 47 (119) | 29 (74) | 20 | 16 (41) | 43 (109) |
| XL | 21 (53) | 53 (135) | 50 | 18.5 | 27 (69) | 17 (43) | 35–38 | 41 (104) | 51 (130) | 30 (76) | 21 | 17 (43) | 43 (109) |
| 2XL | 22 (56) | 56 (142) | 53 | 20 | 27 (69) | 18 (46) | 35–38 | 44 (112) | 54 (137) | 32 (81) | 22 | 18 (46) | 43 (109) |

- Continues to 4XL: shoulder 24, chest 62, pant length 45.
- Short sleeve is 10–11 in.

**Baale ("Premium African Menswear UK"), embroidered senator set: inches, unlabelled, likely garment** [BA1]
- Fit note: "True to size", "Relaxed fit", 3/4-sleeve senator cut, model wears L.

| Size | Back (shoulder) | Body (chest) | Top length | Pant waist (elastic back) | Thigh | Inside leg | Pant length |
|---|---|---|---|---|---|---|---|
| S | 18 (46) | 40 (102) | 33 (84) | 32 (81) | 24 (61) | 32 (81) | 38 (97) |
| M | 18 (46) | 42 (107) | 34 (86) | 34 (86) | 25 (64) | 33 (84) | 40 (102) |
| L | 19 (48) | 46 (117) | 36 (91) | 36 (91) | 26 (66) | 33 (84) | 42 (107) |
| XL | 21 (53) | 50 (127) | 36 (91) | 42 (107) | 30 (76) | 33 (84) | 43 (109) |
| 2XL | 22 (56) | 52 (132) | 37 (94) | 45 (114) | 32 (81) | 33 (84) | 44 (112) |

**David Scott, agbada: "ALL MEASUREMENTS ARE IN INCHES"** [DS1]
- **Garbled columns.** The chart has a 3-value chest cell per size (e.g. M "44/44/46") and a sleeves column of 14–18 that looks like round sleeve.
- **Rows:** trouser length S 37 → XXL 41–44; waist S 29–31, M 32–35, L 36–40, XL 41–43.
- Too ambiguous to use for numbers.

**Unverified: ANKA/Afrikrea agbada listing "Elegance Quality Agbada series"** [ANK1]
- **Source:** the search engine's extract of the listing. The page itself redirected to a 404 when fetched, so these numbers are **not verified**.
- **Robe shoulder:** S 19–20 in, M 20–21, L 21–22.
- **Robe length:** S 52–54 in, M 54–56, L 56–58 (about 132–147 cm).
- **Inner top chest:** S 40–42, M 42–44, L 44–46.
- **Sokoto:** waist 30–32 / 32–34 / 34–36; hip 38–40 / 40–42 / 42–44; thigh 22–23 / 23–24 / 24–25; length 42–43 / 43–44 / 44–45.

**Where the sources disagree:**
- **Body chest bands differ by about one size.** MensKaftan S = 38–40 in, Afrikrea S = 36–38 in. Nabl's §2.4 S = 88–96 cm (34.5–37.75 in) is closest to Afrikrea.
- **Garment chest at M:** Baale 42 in, Deji & Kola 44 in, Afrikan Attire 47 in, a 5 in (13 cm) spread. Afrikan Attire runs roomiest throughout.
- **Shoulder agrees well:** about 18–19 in at S/M and 20 in at L for all three garment charts. Deji & Kola's S is narrower at 17 in.
- **Top length clusters at 33–37 in (84–94 cm)** for senator and inner-agbada tops, barely changing with size. Deji & Kola handles height with a Tall size instead.
- **Trouser length:** 38–45 in (97–114 cm) outseam. Afrikan Attire uses one length (43 in) for S–3XL.
- **Deji & Kola's XL→XXL jump is inconsistent** (chest 50 → 58 in), so treat it as an outlier.
- **Agbada robe:** Dye Lab sells one size in three lengths. The ANKA listing (unverified) sizes the robe S/M/L. Afrikan Attire and Deji & Kola size the set by the inner top. **One size + length options** is the clearest published model for the robe.

### 4.3 Fila / cap sizing (head circumference)

| Source | Sizes |
|---|---|
| Celebrate Mercy, kufi [CM1] | S 22 in / 56 cm, M 22.6 / 57.5, L 23.2 / 59, XL 23.8 / 60.5, 2XL 24.4 / 62. "only a difference of 1.5cm between each size." Measures an existing hat's circumference. |
| MensKaftan, caps [MK1] | S 22 in, M 22.5, L 23, XL 23.5, XXL 24, XXXL 24.5 (≈ 56, 57, 58, 60, 61, 62 cm) |
| Afrikrea seller wandizi, embroidered velvet fila [AFK3] | One size: "Head circumference: 56cm/22''to 61cm/24''". It expands to fit and is foldable, worn tilted. Measure about 1 in above the eyebrows, over the ears, to the bump at the back; level, snug not tight. |
| COS / Arket hats (for comparison, §2.4) [C1][A1] | S 56, M 58, L 60, XL 62 cm |

- **Soft, folding fila** (gobi, abeti-aja in velvet or aso-oke) is sold **one size** across about 56–61 cm.
- **Structured round caps** (kufi-style) are sold in 1.5–2 cm steps from 56 to 62 cm.

### 4.4 How brands present made-to-measure

- **MensKaftan:**
  - Ready-to-wear has a chart. "All Made to Measure (Kaftan/Trad, Agbada, and Tunics) items are crafted from your personal measurements" [MK1].
  - Its MTM guide asks for **neck, shoulder width, sleeve length, bicep, chest, stomach, top length** for tops, and **waist, hip, thigh, leg length (outseam), calf, trouser cuffs** for trousers.
  - Inches by default, with a cm toggle, and a Short / Regular / Long height category.
  - Advice: wear light clothing, remove belts, and have a friend measure shoulder and sleeve [MK2].
- **David Scott:**
  - Asks buyers to "send the following measurements with your order": shoulder to shoulder, height, bust, waist, hip, shoulder–waist, waist–knee, bicep, sleeve length, shoulder–underbust, thigh.
  - Without them, the garment is made to "standard US number sizing" [DS1].
- **Otunba:**
  - "Custom and made-to-order pieces are tailored to your exact measurements."
  - Measurements are emailed. "Measure with a soft tape, over fitted clothing, standing relaxed" [OT1].
- **Deji & Kola:**
  - Fixed sizes plus a Tall size and cuff options (button, double, short sleeve).
  - Custom orders via WhatsApp or email. Hats and shoes "available on request" [DK1][DK2].
- **Fayemz Lifestyle (+234 contact):**
  - A diagrammed list with the fullest Nigerian-tailor vocabulary [FZ1]:
    - head and upper body: cap (around head), neck, shoulder (seam to seam across the back), back, chest, stomach, wrist;
    - lengths and sleeves: sleeve (seam to wrist), top length (neck to mid-thigh), kaftan length, buba top length;
    - trousers: waist, hip, thigh, knee, trouser length (waist to floor), inseam, ankle (trouser opening).
- **ATAFO (Mai Atafo, Lagos):**
  - The V&A describes ready-to-wear, made-to-measure and one-off pieces.
  - The brand "offers a remote customised service through global online platforms like Whatsapp" [VA1].
  - Its own site could not be fetched.
- **Jumia Nigeria (kaftan category):**
  - No chart.
  - Tells shoppers to compare "chest, shoulder width, sleeve length, and overall height," then size up for a looser fit [JU1].

**Common pattern:** ready-to-wear S–XXL, plus a "Custom" option that takes measurements by form, email or WhatsApp.
- **Core custom list:** neck, shoulder, chest, stomach, sleeve length, round sleeve/bicep, top length, waist, hip, thigh, trouser length, ankle/trouser bottom.
- **Also requested:** cap (head circumference) and height.

### 4.5 Recommended consolidated chart for House of Nabl (native wear)

*This is a recommendation derived from the sources above. It is not a published standard. Body bands reuse Nabl's §2.4 tops chart so a customer has one size across Western and native wear. Garment figures are medians of Deji & Kola [DK1], Afrikan Attire [AA1] and Baale [BA1], rounded and smoothed to even steps. Inches are converted from cm.*

**A. Kaftan / senator / buba / agbada inner top: choose by body chest; we publish the finished garment**

| Size | Body chest (fits) | Garment chest | Garment shoulder | Top length (senator, mid-thigh) | Sleeve length (long) | Round sleeve (bicep) |
|---|---|---|---|---|---|---|
| S | 88–96 cm / 34.5–37.75 in | 104 cm / 41 in | 45 cm / 17.75 in | 86 cm / 33.75 in | 61 cm / 24 in | 36 cm / 14.25 in |
| M | 96–104 cm / 37.75–41 in | 112 cm / 44 in | 47.5 cm / 18.75 in | 89 cm / 35 in | 63.5 cm / 25 in | 38 cm / 15 in |
| L | 104–112 cm / 41–44 in | 120 cm / 47.25 in | 50 cm / 19.75 in | 91 cm / 35.75 in | 66 cm / 26 in | 41 cm / 16.25 in |
| XL | 112–120 cm / 44–47.25 in | 128 cm / 50.5 in | 52.5 cm / 20.75 in | 93 cm / 36.5 in | 67.5 cm / 26.5 in | 43 cm / 17 in |
| XXL | 120–128 cm / 47.25–50.5 in | 136 cm / 53.5 in | 55 cm / 21.75 in | 95 cm / 37.5 in | 68.5 cm / 27 in | 46 cm / 18 in |

- **Ease:** about 8–16 cm of chest ease, a relaxed senator fit.
- **Measurement definitions:**
  - Top length: high point of the shoulder (or nape) to hem.
  - Sleeve: shoulder seam to cuff.
- **Variant lengths:**
  - Buba: shorter, about hip length. Publish it per product.
  - Long kaftan: publish per product.
- **Optional Tall variant:** +10–13 cm top length, +3–5 cm sleeve, +3 cm trouser. This copies Deji & Kola's MT [DK1].

**B. Native trousers / sokoto: choose by body waist; drawstring or elastic-back waist**

| Size | Body waist (fits) | Body hip (fits) | Trouser length (outseam, garment) |
|---|---|---|---|
| S | 76–82 cm / 30–32.25 in | 92–98 cm / 36.25–38.5 in | 102 cm / 40.25 in |
| M | 82–88 cm / 32.25–34.75 in | 98–104 cm / 38.5–41 in | 104 cm / 41 in |
| L | 88–96 cm / 34.75–37.75 in | 104–110 cm / 41–43.25 in | 106 cm / 41.75 in |
| XL | 96–104 cm / 37.75–41 in | 110–118 cm / 43.25–46.5 in | 107 cm / 42.25 in |
| XXL | 104–112 cm / 41–44 in | 118–126 cm / 46.5–49.5 in | 108 cm / 42.5 in |

- **Waist bands:**
  - S/M follow Afrikrea and MensKaftan [AFK1][MK1].
  - L–XXL are widened to 8 cm because native trousers usually have an elastic or drawstring waist [BA1].
  - These are narrower than §2.4's tops waist bands, which are a different measurement context.
- **Hip** is my derivation: waist + about 16 cm, cross-checked against the unverified ANKA sokoto figures [ANK1] and Nabl's jeans chart (§2.2).
- **Outseam** is the median of 97–112 cm across [DK1][AA1][BA1][MK1].
- **Also publish per product:** thigh, knee and ankle opening. Afrikan Attire's ankle runs 36–46 cm (S–2XL) [AA1].

**C. Agbada outer robe: one size, choose by height**

| Length | Robe length (shoulder to hem) | Suggested wearer height |
|---|---|---|
| Short | 140 cm / 55 in | up to about 175 cm |
| Regular | 150 cm / 59 in | about 175–185 cm |
| Long | 156 cm / 61.5 in | 185 cm + |

- **Lengths** follow Dye Lab's published short / regular / long [DL1].
- **Height bands are my derivation.** No source maps robe length to height.
- **Width:** state the finished width per product. Dye Lab's varies with fabric width.
- **Sizing the set:** sell the inner top and trousers by charts A and B.

**D. Fila: head circumference**

| Size | Head circumference |
|---|---|
| S | 55–56.5 cm / 21.75–22.25 in |
| M | 56.5–58 cm / 22.25–22.75 in |
| L | 58–59.5 cm / 22.75–23.5 in |
| XL | 59.5–61 cm / 23.5–24 in |
| XXL | 61–62.5 cm / 24–24.5 in |

- **Size steps:** 1.5 cm steps centred on the Celebrate Mercy and MensKaftan nominal sizes [CM1][MK1].
- **Structured caps** (kufi-style, round) use this chart.
- **Soft fila** (gobi, abeti-aja): sell one size "fits 56–61 cm" like [AFK3], or just M/L.
- **How to measure:** about 1 in (2.5 cm) above the eyebrows, over the ears, level and snug [AFK3].

**E. Made-to-measure form for Nabl**
- **Recommended fields** (the union of [MK2], [FZ1], [AA1] and [DK1]), in cm with an inch toggle:
  - **Top:** neck, shoulder (seam to seam across the back), chest, stomach, sleeve length, round sleeve/bicep, wrist, top length (or kaftan / buba length).
  - **Trousers:** waist, hip, thigh, knee, trouser length (waist to floor), ankle / trouser opening.
  - **Cap:** head circumference.
  - **Also:** height and the usual ready-to-wear size.
- **Submission:** offer WhatsApp, as ATAFO and Deji & Kola do [VA1][DK1].
- **Measuring tips:** state who measures and what to wear, following MensKaftan: light clothing, a helper for shoulder and sleeve [MK2].

### 4.6 Pages that could not be fetched or had no chart

| Source | What happened |
|---|---|
| D'IYANU (`diyanu.com/pages/size-chart`, `/pages/new-size-chart`) | Pages loaded but the chart is rendered by script; no men's numbers came through |
| Kente Gentlemen (`/pages/size-chart`) | 404 |
| Ofuure (`/pages/size-guide`) | 404 |
| African Premier | Connection reset |
| Mai Atafo | Connection reset (`maiatafo.com`) |
| Emmy Kasbit | 404 (`emmykasbit.com/pages/size-guide`) |
| Wole Lagos (`wolelagos.com`) | Did not resolve |
| Orange Culture | I tried a misspelled domain. The Industrie Africa product pages were found in search but their size-guide link wasn't captured |
| Ugo Monye, Kosibah, Deola Sagoe, Tokyo James, Lagos Space Programme | No size guide found via search |
| Etsy listings | 403 |
| Several Afrikrea/ANKA agbada listings | Redirected to 404s; hence [ANK1] is search-extract only |
| `ifeystyles.com` | Did not resolve |
| Africa Blooms | Empty page |
| `kaftanbuzz.com` | Redirected to an unrelated domain, which I did not follow |
| Konga | Not reached |

---

## Sources

- [B1] Baymard Institute, "Apparel Size Information" (10 sizing practices): https://baymard.com/blog/apparel-size-information
- [B2] Baymard Institute, size-guide design examples: https://baymard.com/ecommerce-design-examples/size-guide
- [N1] NN/g, Feifei Liu, "Size Guides and Product Measurements for International Shoppers" (2022): https://www.nngroup.com/articles/sizes-measurements-ecommerce/
- [N2] NN/g, Amy Schade, "Mobile Tables: Comparisons and Other Data Tables" (2017): https://www.nngroup.com/articles/mobile-tables/
- [W1] W3C, Understanding WCAG 2.2 SC 1.4.10 Reflow: https://www.w3.org/WAI/WCAG22/Understanding/reflow.html
- [W2] W3C WAI Tables tutorial, tables with two headers: https://www.w3.org/WAI/tutorials/tables/two-headers/
- [I1] ISO 8559-1:2017, anthropometric definitions for body measurement: https://www.iso.org/standard/61686.html
- [I2] ISO 8559-2:2025, primary and secondary dimension indicators: https://www.iso.org/standard/85590.html (2017 edition withdrawn: https://www.iso.org/standard/64075.html)
- [C1] COS men's size guide (UAE storefront fragment): https://ae.cos.com/en/fragments/pdp/size-guide/size-guide-men
- [C2] COS size guide (US, global page structure): https://www.cos.com/en-us/customer-service/size-guide
- [A1] Arket, size guides for men: https://www.arket.com/en-ww/customer-service/size-guide/men/
- [L1] Levi's US size chart and guide: https://www.levi.com/US/en_US/info/sizeguide
- [L2] Levi's help centre, Product Size Guide: https://help.levi.com/hc/en-us/articles/360025097092-Levi-s-Product-Size-Guide
- [OL1] Our Legacy, New Box T-Shirt product page (size-guide modal): https://www.ourlegacy.com/new-box-t-shirt
- [ALD1] Aimé Leon Dore, The Esco Tee product page (Sizing panel): https://www.aimeleondore.com/products/the-esco-tee
- [APC1] A.P.C. US size guide: https://www.apc-us.com/pages/size-guide
- [AFK1] Afrikrea (the-sufficient-store, ships from Nigeria), Khaki Olive Senator kaftan listing + general size guide: https://afrikrea.co/en/article/khaki-olive-senator-kaftan-native-wear-men-s-nigerian-traditional-outfit-men-2-pieces-set-kaki-for-him-polyester-linen/HJIQA7M
- [AFK2] Afrikrea (same shop), Men's White 3-piece Agbada listing + general size guide: https://afrikrea.co/en/article/men-s-white-3-piece-agbada-set-nigerian-yoruba-traditional-attire-men-traditional-clothings-white-for-him-cotton/T29BPW4
- [AFK3] Afrikrea (wandizi), Embroidered Velvet Fila Cap: https://afrikrea.co/en/article/embroidered-velvet-fila-cap-yoruba-groom-s-hat-hats-caps-headgear-for-him-velvet/YELX9PW
- [ANK1] ANKA/Afrikrea, "Elegance Quality Agbada series" (numbers from the search-engine extract only; the page 404'd on fetch): https://marketplace.anka.africa/article/elegance-quality-agbada-series-men-traditional-clothings-blue-for-him-cotton-handwoven-cloth/91UB3E8
- [DK1] Deji & Kola, Monochrome Black Long Senator Kaftan: https://dejiandkola.com/product/a-monochrome-charcoal-black-long-senator-kaftan-matching-round-cap/
- [DK2] Deji & Kola, Agbada "Arewa" look: https://dejiandkola.com/product/the-agbada-arewa-look-1/
- [AA1] Afrikan Attire, Black with Gold Monogram Embroidery Men's Agbada: https://afrikanattire.com/products/agbada-3pcs-black-with-gold-menogram-embroidery-men
- [BA1] Baale, Embroidered Kaftan Senator Set: https://shopbaale.com/products/luxury-embroidered-kaftan-001-grey
- [DS1] David Scott, The Porcelain Agbada: https://davidscottonline.com/products/the-porcelain-agbada
- [DL1] Dye Lab, Sizing Guide (one-size agbada lengths): https://dyelab.ng/pages/sizing-guide
- [MK1] MensKaftan, Size Guide – Others (ready-to-wear incl. caps): https://menskaftan.com/size-guide-others
- [MK2] MensKaftan, Size Guide – MTM: https://menskaftan.com/size-guide-mtm
- [FZ1] Fayemz Lifestyle, kaftan measurement guide: https://fayemzlifestyle.com/measurement-copy/
- [OT1] Otunba, African Men's Kaftan (custom senator wear): https://otunbastore.com/products/african-mens-kaftan-custom-senator-wear-blue-design
- [CM1] Celebrate Mercy, Kufi Measurement Guide: https://store.celebratemercy.com/pages/kufi-measurement-guide
- [VA1] V&A collections, ATAFO object record (gallery label): https://collections.vam.ac.uk/item/O1678646
- [JU1] Jumia Nigeria, men's kaftan S–XXXL listing page (FAQ sizing advice): https://www.jumia.com.ng/slp/sizes-s-to-xxxl-mens-kaftan
