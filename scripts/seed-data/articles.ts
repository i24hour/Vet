import type { ArticleSeed } from "./types";

export const articles: ArticleSeed[] = [
  {
    slug: "how-to-approach-veterinary-anatomy",
    title: "How to approach veterinary anatomy",
    excerpt:
      "A practical study method for veterinary anatomy: learn the language first, then combine systematic reading, diagrams and species comparison.",
    category: "Study Guides",
    authorName: "TOPICALLY Editorial Team",
    coverUrl: "/images/anatomy.webp",
    coverAlt: "A mounted bovine skeleton displayed in profile against a black background in a veterinary anatomy museum.",
    metaDescription:
      "A study guide on approaching veterinary anatomy through terminology, planes, diagrams, systematic and regional reading, and species comparison.",
    body: `## Begin with the language of anatomy

Veterinary anatomy becomes manageable when the descriptive language is secure. Before memorising individual muscles or foramina, learn the directional terms and the named planes. **Cranial** and **caudal**, **dorsal** and **ventral**, **medial** and **lateral**, and **proximal** and **distal** appear in almost every description. The **median**, **sagittal**, **dorsal** and **transverse** planes tell you how a specimen or diagram has been cut.

Write a short glossary in your own words and use the terms while you study. A sentence such as “the kidney lies in the dorsal abdomen” is a start, but a better sentence also names the side, the vertebral level and the neighbouring organs.

## Study by system and by region

Undergraduate anatomy is organised in two complementary ways. **Systematic anatomy** follows organ systems: bones, joints, muscles, vessels, nerves and viscera. **Regional anatomy** asks what lies in the thorax, the abdomen, the neck or the distal limb, and how those structures relate to one another.

Use both. After reading the osteology of the forelimb, return to a regional view of the shoulder or the carpus and ask which muscles, vessels and nerves share that space. Clinical work is regional: an injection or a lameness examination presents a place on the body, not a chapter heading.

## Draw, label and compare

Diagrams are not decoration. Drawing a bone, a joint or the stomach compartments forces you to recall shape, surfaces and relations. Label in pencil, check against a reliable figure, and redraw from memory the next day.

Species comparison should be deliberate. The ruminant stomach, the equine hindgut and the avian digestive tract are standard examples. When you learn a structure in the ox, note whether the same statement holds for the horse, dog or fowl.

## A weekly routine that stays realistic

A workable routine is to take one region or system at a time:

- Read the terminology and the main structures.
- Study one or two clear diagrams and redraw them.
- List species differences that are actually described in your textbook.
- Close the book and write a short account from memory.
- Attempt a few identification or short-answer questions.

A small set of diagrams that you can reproduce is more useful than a folder you never open.

## Prepare for examinations without neglecting understanding

University papers commonly ask for definitions, labelled diagrams, relations of organs, and comparative notes. Practise writing a diagram with a title, labels and a brief legend. For a descriptive question, use a consistent order: location, parts, relations, and species differences where relevant.

Anatomy rewards repeated contact. Short, frequent revision of diagrams is more effective than reading the whole syllabus once just before the paper. Knowing where a structure lies is the first step towards understanding what it does.`,
  },
  {
    slug: "understanding-hardy-weinberg-with-a-worked-example",
    title: "Understanding Hardy-Weinberg with a worked example",
    excerpt:
      "Allele frequencies, genotype frequencies and a fully worked numerical example of the Hardy-Weinberg principle for a two-allele locus.",
    category: "Study Guides",
    authorName: "TOPICALLY Editorial Team",
    coverUrl: "/images/genetics.webp",
    coverAlt: "A reddish-brown Gir cow with a pronounced hump, long pendulous ears, and curved horns standing in profile on dry straw in an open farmyard.",
    metaDescription:
      "A study guide explaining the Hardy-Weinberg principle with allele frequencies, genotype frequencies and a worked numerical example.",
    body: `## What the principle states

The Hardy-Weinberg principle describes a large, randomly mating population in which allele and genotype frequencies remain constant from generation to generation, provided that mutation, migration, selection and genetic drift are negligible. It is a **null model**. Real livestock populations often depart from it, but the equations remain the starting point for estimating allele frequencies.

Consider one locus with two alleles, **A** and **a**. Let **p** be the frequency of **A** and **q** the frequency of **a**. Then **p + q = 1**. If mating is random, the expected genotype frequencies are **AA = p²**, **Aa = 2pq** and **aa = q²**, and **p² + 2pq + q² = 1**.

## Estimating allele frequencies

If the genotypes can all be distinguished, count them. Suppose a sample of 200 animals contains 98 **AA**, 84 **Aa** and 18 **aa**. Each animal carries two alleles, so there are 400 alleles.

- Number of **A** alleles = (2 × 98) + 84 = 280
- **p = 280 / 400 = 0.70**
- **q = 1 − p = 0.30**

The same **q** is obtained from the **a** alleles: [(2 × 18) + 84] / 400 = 0.30.

## A worked check of genotype frequencies

Using **p = 0.70** and **q = 0.30**:

- Expected **AA** = p² = 0.49, or 98 animals in 200.
- Expected **Aa** = 2pq = 0.42, or 84 animals in 200.
- Expected **aa** = q² = 0.09, or 18 animals in 200.

In this constructed sample the observed counts match the expectations exactly. In real data they rarely match perfectly. For undergraduate work, the essential skills are to calculate **p** and **q**, to write the expected genotype frequencies, and to state the assumptions.

## Recessive phenotypes

If **a** is completely recessive, only **aa** can be counted directly. Under Hardy-Weinberg assumptions, the frequency of the recessive phenotype is **q²**, so **q** is the square root of that frequency. If a recessive phenotype has frequency 0.01, then **q = 0.10**, **p = 0.90**, and the expected heterozygote frequency is **2pq = 0.18**. This shortcut is valid only if the assumptions are reasonable.

## Why breeders still use it

Hardy-Weinberg calculations help estimate how common an allele or a carrier genotype may be. They do not replace pedigree records or selection. Selection, non-random mating and small population size change frequencies. Learn the algebra first, then ask which assumption fails in the population you are studying.`,
  },
  {
    slug: "planning-revision-for-a-veterinary-entrance-exam",
    title: "Planning revision for a veterinary entrance examination",
    excerpt:
      "How to turn an official syllabus into a revision plan, using topic lists, active recall, previous-year questions and timed practice.",
    category: "Study Guides",
    authorName: "TOPICALLY Editorial Team",
    coverUrl: "/images/icar.webp",
    coverAlt: "Three students studying at a long library table, taking notes among open books with wooden bookshelves behind them.",
    metaDescription:
      "A study guide on planning revision for a veterinary entrance examination using the official syllabus, active recall, previous-year questions and mocks.",
    body: `## Start from the official notification

Entrance examinations change. Before you build a timetable, download the **latest official notification** and read the eligibility rules, the paper pattern, the marking scheme and the syllabus. Third-party topic lists are useful only after they have been checked against that document. If a topic is absent from the official syllabus, it should not dominate your revision.

Write the subjects as a single checklist. For a postgraduate animal science paper this commonly includes anatomy, physiology, nutrition, genetics and breeding, livestock production, products technology and extension, but the notification is the authority.

## Turn the syllabus into weekly work

A revision plan is a list of topics with dates. Divide each subject into units that you can finish in one or two sittings. For each unit, plan three actions:

- **Review** the core notes or textbook pages.
- **Recall** the material by writing headings, diagrams or short answers from memory.
- **Check** yourself with questions, then correct the errors in the notes.

Place weaker subjects earlier in the week, when attention is better. Keep one short slot for mixed questions so that subjects are not revised in complete isolation.

## Use previous-year questions carefully

Previous-year questions show the style of wording and the topics that have been asked before. They are not a guarantee of the next paper. After attempting a set, classify each error as a fact never learned, a fact not recalled, a misread question, or confusion between similar terms. Keep a short error log rather than only a score.

## Practise under timed conditions

Untimed reading can hide slow recall. Once a subject has been revised, attempt a timed set or a mock paper that follows the official pattern as closely as you can determine it. Mark the paper with the published scheme, including negative marking if the examination uses it. Review every incorrect and every guessed item. Leave items you cannot answer and return to them.

## Keep the last phase simple

In the final stretch, stop collecting new sources. Revise from condensed notes, redraw the diagrams you still cannot reproduce, and repeat the definitions that examinations regularly require. On the day before the paper, read the notification again for reporting time, permitted materials and identification requirements.

A plan does not replace understanding with shortcuts. It makes the official syllabus visible, converts it into repeated recall, and uses questions to show what still needs work. That is a sound method for veterinary entrance preparation.`,
  },
];
