import type { LessonSeed } from "./types";

/** Two written lessons for the first chapter of each subject course. */
export const lessonsByCourse: Record<string, LessonSeed[]> = {
  "veterinary-anatomy": [
    {
      title: "Introduction to veterinary anatomy",
      summary: "What veterinary anatomy studies, how gross anatomy is approached, and why structure matters in clinical work.",
      isPreview: true,
      practice: [
        "Distinguish systematic anatomy from regional anatomy with one example of each.",
        "Name three domestic species commonly studied in veterinary anatomy and one structural difference among them.",
        "Explain why anatomical landmarks are useful during clinical examination.",
      ].join("\n"),
      body: `## What veterinary anatomy studies

Veterinary anatomy is the scientific study of the **structure of domestic animals**. It describes bones, joints, muscles, vessels, nerves and internal organs, and it explains how those parts are arranged. Knowledge of structure is the starting point for physiology, pathology, medicine and surgery.

Anatomy is examined at more than one level. **Gross anatomy** deals with structures seen without a microscope. **Histology** examines tissues under the microscope. **Embryology** follows development from the fertilised egg to the newborn. In undergraduate study, gross anatomy receives particular attention because examination, imaging and surgery depend on it.

## Systematic and regional approaches

Two complementary methods are used. **Systematic anatomy** describes the body by organ systems, such as the skeletal, muscular, digestive or nervous system. **Regional anatomy** describes the structures that lie together in one part of the body, for example the thorax or the distal forelimb.

The principal domestic species include cattle, buffalo, sheep, goats, horses, pigs, dogs and poultry. The shared body plan is modified in each species:

- Ruminants possess a complex stomach with rumen, reticulum, omasum and abomasum.
- The horse has a simple stomach and a large hindgut, including a capacious caecum.
- Birds have a beak, crop, proventriculus and gizzard rather than teeth and a simple stomach.

## Why anatomy matters in practice

Anatomical landmarks guide palpation, auscultation, injections and surgical incisions. Knowledge of joints helps explain lameness. Knowledge of the thorax and abdomen helps interpret clinical signs. Drawing diagrams fixes spatial relationships that prose alone cannot convey.

Study is most effective when terminology, diagrams and species comparison are practised together, rather than memorising isolated names.`,
    },
    {
      title: "Anatomical terminology and anatomical planes",
      summary: "Directional terms and the median, sagittal, dorsal and transverse planes used to describe the animal body.",
      isPreview: false,
      practice: [
        "Define cranial, caudal, dorsal and ventral as used in veterinary anatomy.",
        "Distinguish the median plane from a sagittal plane.",
        "State why a standard anatomical position is needed before directional terms can be applied.",
      ].join("\n"),
      body: `## Why standard terms are required

Anatomical descriptions must remain unambiguous when the animal moves or a specimen is rotated. Veterinary anatomy therefore uses a **standard set of directional terms** and **named planes**. The terms assume a conventional standing position, with the animal on all four limbs and the head directed forwards.

## Directional terms

The following terms are used throughout gross anatomy:

- **Cranial** means towards the head; **caudal** means towards the tail.
- **Dorsal** means towards the back; **ventral** means towards the belly.
- **Medial** means towards the median plane; **lateral** means away from that plane.
- **Proximal** means nearer the trunk; **distal** means farther from it.
- **Rostral** is used on the head for structures towards the muzzle.
- **Palmar** is the caudal surface of the forelimb below the carpus; **plantar** is the corresponding surface of the hindlimb below the tarsus.

On the limbs, dorsal is also used for the front surface of the paw or hoof, a specialised usage that should be learned separately.

## Anatomical planes

A **plane** is an imaginary flat surface that divides the body or an organ.

- The **median plane** divides the body into equal right and left halves.
- A **sagittal plane** is any plane parallel to the median plane.
- A **dorsal plane** divides the body into dorsal and ventral parts.
- A **transverse plane** cuts across the long axis of the body, limb or organ.

Sections used in imaging and dissection are named from these planes. A transverse section of the thorax shows the relations of the heart and lungs at one level.

## Using the language

When describing a structure, state its position, surfaces and relations with these terms. Accurate terminology is the first requirement of a sound anatomical answer.`,
    },
  ],
  "veterinary-physiology": [
    {
      title: "General and cellular physiology",
      summary: "Homeostasis, the cell as the functional unit, and the membrane processes that keep the internal environment stable.",
      isPreview: true,
      practice: [
        "Define homeostasis and give one example of a regulated variable in mammals.",
        "Distinguish passive diffusion from active transport across a cell membrane.",
        "Explain why the sodium-potassium pump is important for resting membrane potential.",
      ].join("\n"),
      body: `## Physiology and homeostasis

Physiology is the study of **function** in living animals. Veterinary physiology applies that study to domestic species. A central idea is **homeostasis**: maintenance of a stable internal environment despite outside change. Body temperature, blood glucose, plasma osmolarity and acid-base balance are familiar regulated variables.

Homeostasis depends on receptors that detect change, control centres that compare the signal with a set range, and effectors that restore balance. Many loops use **negative feedback**. A rise in plasma glucose promotes insulin release, which lowers glucose towards the normal range.

## The cell as the functional unit

The cell is the smallest unit that carries out the processes of life. The **plasma membrane** is a phospholipid bilayer with embedded proteins. It separates intracellular fluid from extracellular fluid and controls what enters or leaves the cell.

Membrane transport occurs in several ways:

- **Simple diffusion** moves small lipid-soluble substances down a concentration gradient.
- **Facilitated diffusion** uses membrane proteins but still follows the gradient.
- **Active transport** moves substances against a gradient and requires energy, usually from ATP.
- **Osmosis** is the net movement of water towards the side of higher solute concentration.

## Resting membrane potential

Most cells maintain a **resting membrane potential**, with the inside negative relative to the outside. Potassium ions are the main contributor because the resting membrane is more permeable to potassium than to sodium. The **sodium-potassium pump** exports three sodium ions and imports two potassium ions, using ATP. This pump helps maintain the ion gradients on which nerve and muscle excitability depend.

## From cell to organ system

Organ function is the coordinated activity of specialised cells. Understanding membrane transport and energy use at cell level makes later topics, such as the cardiac cycle or urine formation, easier to follow as organised physiology.`,
    },
    {
      title: "Blood, body fluids and haematology",
      summary: "Body-fluid compartments, the composition of blood, and the roles of erythrocytes, leucocytes and platelets.",
      isPreview: false,
      practice: [
        "Name the two principal body-fluid compartments and the fluid that lies between cells.",
        "State the main function of haemoglobin.",
        "Distinguish the roles of neutrophils, lymphocytes and platelets.",
      ].join("\n"),
      body: `## Body-fluid compartments

Water is distributed between **intracellular fluid**, inside cells, and **extracellular fluid**, outside cells. Extracellular fluid includes **plasma** and **interstitial fluid**, which bathes the cells. Plasma and interstitial fluid exchange water and small solutes across capillary walls. Plasma proteins, especially albumin, contribute to **colloid osmotic pressure**, which helps retain fluid in the vascular compartment.

## Composition of blood

Blood consists of plasma and formed elements. Plasma is mostly water, with proteins, electrolytes, nutrients, hormones and wastes. The formed elements are:

- **Erythrocytes**, which transport oxygen.
- **Leucocytes**, which take part in defence.
- **Platelets**, which are essential for haemostasis.

In mammals, mature erythrocytes lack a nucleus and are packed with **haemoglobin**. Haemoglobin binds oxygen in the lungs and releases it in the tissues. The packed cell volume, or haematocrit, is the percentage of blood volume occupied by erythrocytes.

## Haematology in outline

Leucocytes are classified as granulocytes and agranulocytes. **Neutrophils** are important in acute bacterial infection and phagocytosis. **Lymphocytes** mediate specific immune responses. **Eosinophils** increase in many parasitic and allergic conditions. **Monocytes** leave the blood and become macrophages in tissues.

Platelets adhere to damaged vessel walls, aggregate, and support the coagulation cascade that converts fibrinogen to fibrin. The result is a clot that limits blood loss.

## Clinical relevance

A blood sample can report erythrocyte indices, leucocyte counts and platelet numbers. These values help detect anaemia, inflammation or a clotting disorder. Interpretation requires knowledge of the species, because reference ranges differ among cattle, horses, dogs and other domestic animals.`,
    },
  ],
  "animal-nutrition": [
    {
      title: "Introduction to animal nutrition and nutritional terms",
      summary: "Why animals need nutrients, how feeds are described, and the meaning of dry matter, crude protein and related terms.",
      isPreview: true,
      practice: [
        "Define a nutrient and list the six classes of nutrients commonly recognised in animal nutrition.",
        "Explain why feed composition is often expressed on a dry-matter basis.",
        "State how crude protein is estimated from nitrogen content.",
      ].join("\n"),
      body: `## Purpose of animal nutrition

Animal nutrition is the science of how feeds supply substances that support maintenance, growth, reproduction, lactation, work and health. A **nutrient** is a feed constituent that aids in the support of life. Domestic animals obtain nutrients from forages, concentrates and supplements.

The six classes of nutrients usually listed are **water, carbohydrates, proteins, fats, minerals and vitamins**. Energy is supplied mainly by carbohydrates and fats. Protein supplies amino acids. Minerals and vitamins are needed in smaller amounts but are essential for metabolism and bone formation.

## Common nutritional terms

Examination answers often depend on precise definitions:

- **Ration** is the feed allowed to an animal in a day.
- **Balanced ration** supplies required nutrients in the correct proportions for a stated purpose.
- **Dry matter** is the feed remaining after water is removed. Expressing nutrients on a dry-matter basis allows fair comparison of wet fodder with dry grain.
- **As-fed** basis includes the water present in the feed as offered.

## Proximate analysis

The Weende scheme divides dry matter into **crude protein, ether extract, crude fibre, ash and nitrogen-free extract**. These fractions are laboratory estimates, not pure compounds.

**Crude protein** is estimated by measuring nitrogen and multiplying by 6.25, because many proteins contain about 16 per cent nitrogen. **Ether extract** estimates fat. **Crude fibre** estimates cellulose, lignin and related cell-wall material. **Ash** is the mineral residue after burning. **Nitrogen-free extract** is calculated by difference and represents mainly starches and sugars.

## From terms to practice

Once a feed is described in these terms, it can be compared with the nutrient requirements of a stated class of animal. Nutrition proceeds from analysis of the feed, through knowledge of digestion, to formulation of a ration that meets those requirements.`,
    },
    {
      title: "Carbohydrates, proteins and fats",
      summary: "Nutritional roles of the energy-yielding organic nutrients and the difference between ruminant and non-ruminant use of fibre and protein.",
      isPreview: false,
      practice: [
        "Give one structural carbohydrate and one storage carbohydrate of nutritional importance.",
        "Explain why lysine and methionine are often discussed in pig and poultry diets.",
        "State one function of dietary fat besides supplying energy.",
      ].join("\n"),
      body: `## Carbohydrates

Carbohydrates are the main energy source in most livestock diets. They include **sugars, starch and fibre**. Starch is digested by enzymes in the small intestine of pigs and poultry, yielding glucose. Cellulose is a structural carbohydrate of the plant cell wall. Mammalian enzymes do not digest cellulose; ruminants rely on **microbial fermentation**.

In the rumen, microbes ferment carbohydrates to **volatile fatty acids**, chiefly acetate, propionate and butyrate. These acids provide a large share of the ruminant’s energy. Propionate is an important precursor for glucose synthesis in the liver.

## Proteins and amino acids

Proteins are chains of **amino acids**. They supply building blocks for tissue, enzymes and milk protein. Amino acids that must be provided in the diet are **essential amino acids**.

- In pigs and poultry, diets often need attention to **lysine** and **methionine**.
- In ruminants, rumen microbes synthesise microbial protein from ammonia and carbon skeletons.
- Excess protein is not stored as protein; the nitrogen is excreted mainly as urea.

## Fats

Fats are concentrated energy sources and supply **essential fatty acids**. They also aid absorption of fat-soluble vitamins and contribute to cell membranes. In ruminants, unsaturated fatty acids are largely hydrogenated by rumen microbes. High levels of unprotected fat can impair fibre digestion, so practical rations limit added fat.

## Putting the nutrients together

A sound ration matches digestive physiology. Non-ruminants need digestible starch and a suitable amino-acid balance. Ruminants need fermentable fibre to maintain rumen function, together with energy and nitrogen sources that support microbial growth.`,
    },
  ],
  "livestock-production-and-management": [
    {
      title: "Introduction to livestock production",
      summary: "The place of livestock in agriculture, the main farm species, and the management questions that organise the subject.",
      isPreview: true,
      practice: [
        "State three contributions of livestock to a mixed farming system.",
        "Name the principal livestock species covered in this course.",
        "Explain why management practices must be adapted to species, climate and the purpose of keeping the animals.",
      ].join("\n"),
      body: `## Livestock in agriculture

Livestock production is the organised keeping of farm animals for milk, meat, eggs, fibre, draught, manure and other products. In mixed farming, animals convert fodder and crop residues into food and income, and they return manure to the land.

The subject is not limited to feeding. Successful production depends on **breeding, housing, health care, reproduction, marketing and record keeping**. A herd that is well fed but poorly housed or irregularly bred will not meet its productive potential.

## Principal farm species

Undergraduate livestock production usually covers:

- **Cattle**, kept for milk, draught, meat or dual purpose.
- **Buffalo**, especially important for milk in many Indian farming systems.
- **Sheep**, kept for wool, meat and, in some regions, milk.
- **Goats**, valued for milk, meat and skin.
- **Swine**, kept mainly for meat.
- **Poultry**, kept for eggs or meat.

Cattle, buffalo, sheep and goats are ruminants; pigs and poultry are not. Each species has its own reproductive pattern, housing need and disease risk.

## Systems of production

Livestock may be kept in extensive, semi-intensive or intensive systems. Extensive systems rely largely on grazing. Intensive systems provide most feed in confinement and require closer control of housing, ventilation and biosecurity. Many farms use intermediate systems that combine stall feeding with limited grazing.

## What management aims to achieve

Good management aims to keep animals healthy and productive while using feed, labour and housing efficiently. It includes identification, grouping by age and production stage, clean water, timely breeding, care of the newborn, and isolation of sick stock. Later lessons apply these principles species by species.`,
    },
    {
      title: "Importance of livestock and an overview of breeds",
      summary: "Why breeds are classified, the difference between indigenous and exotic stock, and examples commonly cited in examinations.",
      isPreview: false,
      practice: [
        "Distinguish an indigenous breed from an exotic breed in the Indian context.",
        "Name one indigenous dairy cattle breed and one buffalo breed commonly kept for milk.",
        "Explain why breed choice should match climate, feed resources and the intended product.",
      ].join("\n"),
      body: `## Why livestock matter

Livestock contribute to human nutrition through milk, meat and eggs. They contribute to farm income, utilise crop by-products, and in some regions still provide draught power. Hides, wool and manure are additional products. These contributions depend on animals adapted to local feed and climate and managed so that disease and underfeeding do not erase the potential of the breed.

## What a breed is

A **breed** is a group of domestic animals that share a common origin and distinctive characteristics, such as coat colour, body size or production type, and that transmit those characteristics to their offspring. Students are expected to recognise important breeds and to associate them with species, origin and main use.

## Indigenous and exotic breeds

**Indigenous breeds** originated in the country or region and are generally better adapted to local heat, parasites and seasonal feed shortage. **Exotic breeds** were developed elsewhere and are often selected for high production under favourable feeding.

- Indigenous dairy cattle examples include **Sahiwal, Gir, Red Sindhi and Tharparkar**.
- **Murrah** is a widely kept Indian dairy buffalo breed.
- Exotic dairy cattle examples include **Holstein-Friesian** and **Jersey**.
- Exotic animals usually need better nutrition, housing and health care than hardy indigenous stock.

Crossbreeding of indigenous cows with exotic dairy breeds has been used to raise milk yield while retaining some adaptation. A high-yielding genotype cannot express its potential on a deficient ration.

## Choosing stock

Breed selection should follow the purpose of the farm. Climate, available fodder, disease challenge and market demand all influence the choice. Breed charts are useful because many examination questions ask for origin, distinctive features and utility.`,
    },
  ],
  "animal-genetics-and-breeding": [
    {
      title: "Introduction to genetics and cell division",
      summary: "Genes, chromosomes and the difference between mitosis and meiosis as the cellular basis of inheritance.",
      isPreview: true,
      practice: [
        "Define a gene, a locus and an allele.",
        "State the main outcome of mitosis and of meiosis.",
        "Explain why meiosis is essential for sexual reproduction.",
      ].join("\n"),
      body: `## Genetics in animal science

Genetics is the study of **heredity and variation**. In livestock it explains why offspring resemble their parents and how selection can change a population. A **gene** occupies a **locus** on a chromosome. Alternative forms of a gene are **alleles**. An animal with two identical alleles is **homozygous**; one with two different alleles is **heterozygous**. The genetic constitution is the **genotype**. The observable characteristic is the **phenotype**.

## Chromosomes

In domestic mammals, chromosomes occur in pairs in somatic cells. Cattle have 60 chromosomes, sheep 54, goats 60, pigs 38, horses 64 and dogs 78. In mammals the female is XX and the male is XY. In birds the female is the heterogametic sex.

## Mitosis

**Mitosis** divides a somatic cell into two daughter cells with the same chromosome number as the parent cell. After DNA replication, sister chromatids separate and each daughter nucleus receives a complete set. Mitosis allows growth and replacement of cells. The main stages are prophase, metaphase, anaphase and telophase.

## Meiosis

**Meiosis** occurs in the germline and produces gametes. Two successive divisions follow one round of DNA replication, so the chromosome number is halved.

- Homologous chromosomes pair, and **crossing over** exchanges segments.
- Independent assortment of chromosome pairs increases variation.
- Fertilisation restores the diploid number.

Without meiosis, chromosome number would double in each generation.

## Why this matters for breeding

Mendelian ratios and the transmission of chromosomal abnormalities rest on these cell divisions. A breeding programme cannot change segregation, but it can change which animals become parents and therefore which alleles increase in the next generation.`,
    },
    {
      title: "Mendelian genetics",
      summary: "Segregation, independent assortment, dominance and the Punnett-square reasoning used in simple inheritance problems.",
      isPreview: false,
      practice: [
        "State Mendel’s law of segregation in one or two sentences.",
        "In a monohybrid cross of two heterozygotes with complete dominance, give the expected phenotypic ratio.",
        "Explain the difference between genotype and phenotype using the symbols A and a.",
      ].join("\n"),
      body: `## Mendel’s experiments

Gregor Mendel studied inheritance in garden peas and deduced principles that apply to diploid animals. He followed discrete traits, counted progeny, and inferred that hereditary factors are transmitted as units. Those factors are now called genes.

## Law of segregation

The **law of segregation** states that the two alleles of a gene separate during gamete formation, so that each gamete carries only one allele. If a heterozygous animal is **Aa**, half of its gametes carry **A** and half carry **a**, on average.

In the cross **Aa × Aa**, zygotes occur in the genotypic ratio **1 AA : 2 Aa : 1 aa**. If **A** is completely dominant to **a**, the phenotypic ratio is **3 : 1**.

## Law of independent assortment

The **law of independent assortment** states that alleles of different genes assort independently if the loci are on different chromosomes or far apart. A dihybrid cross **AaBb × AaBb**, with complete dominance at both loci, gives the phenotypic ratio **9 : 3 : 3 : 1**. Closely linked genes do not assort independently.

## Dominance and related patterns

Complete dominance is only one pattern:

- In **incomplete dominance**, the heterozygote is intermediate.
- In **codominance**, both alleles are expressed.
- Some alleles are lethal when homozygous and alter expected ratios.
- Sex-linked genes show different reciprocal-cross results.

## Working a simple problem

A Punnett square displays gametes and zygotes. Write the parental genotypes, the gametes, then the combinations. State whether the question asks for a genotypic or phenotypic ratio. Many production traits are **quantitative** and require later topics such as heritability, but they still rest on the same transmission of alleles.`,
    },
  ],
  "veterinary-extension-education": [
    {
      title: "Introduction to veterinary extension education",
      summary: "Meaning and scope of extension, how it differs from formal teaching, and why livestock owners are the primary audience.",
      isPreview: true,
      practice: [
        "Define veterinary extension education in your own words.",
        "Give two differences between extension education and formal classroom teaching.",
        "Name two groups who commonly receive livestock extension messages.",
      ].join("\n"),
      body: `## Meaning of extension

Extension education is an **out-of-school system of education** that helps people identify needs, acquire useful knowledge and skills, and apply them in daily life. **Veterinary extension education** applies that process to animal husbandry, veterinary care and related rural livelihoods. Its purpose is to support informed decisions by livestock owners, not merely to announce a recommendation.

Extension includes advisory work by veterinary departments, animal husbandry offices, cooperatives and other service providers. The common feature is **education of adults in their own setting**.

## How extension differs from formal teaching

Formal education usually follows a prescribed curriculum and assesses learners by examination. Extension differs in several ways:

- Learners are usually adults who already keep animals.
- Participation is voluntary.
- Content starts from local problems, such as calf mortality or fodder shortage.
- Methods include farm visits, demonstrations, group meetings and mass media.
- Success is judged by adoption of improved practices, not only by recall of facts.

Recommendations must still rest on sound veterinary science. What changes is the method of teaching.

## Scope of veterinary extension

The scope includes breeding, feeding, housing, vaccination, parasite control, clean milk production, marketing and farm records. It also includes organisation of livestock owners and feedback from the field. Veterinarians in extension roles diagnose production constraints, advise on prevention, and cooperate with specialists when an outbreak or breeding programme requires it.

## Principles to keep in view

Effective extension is based on the needs of the people, uses participatory methods, starts at the existing level of knowledge, and aims at change that people accept as beneficial. Later lessons examine communication, adoption of innovations and programme planning in more detail.`,
    },
    {
      title: "Principles and philosophy of extension",
      summary: "The guiding principles of extension work and the idea that people learn best when they take part in solving their own problems.",
      isPreview: false,
      practice: [
        "State the principle of interest and need in extension work.",
        "Explain why extension should start from the existing knowledge of the farmer.",
        "Distinguish a top-down recommendation from a participatory approach.",
      ].join("\n"),
      body: `## Philosophy of extension

The philosophy of extension is that rural people can improve their lives when they are helped to learn, to organise and to act on reliable information. Extension is **education for action**. It respects the farmer and treats local experience as a starting point. The extension worker is a teacher and facilitator, not a substitute decision-maker.

Programmes that ignore felt needs are poorly attended. Advice that cannot be carried out with local resources is not adopted. Lasting change usually requires that people understand why a practice works.

## Common principles

The following principles are widely taught:

- **Interest and need.** Work should begin with what people recognise as important.
- **Cultural difference.** Beliefs, language and farming calendars differ among communities.
- **Participation.** People support what they help to plan.
- **Adaptability.** Methods should change when conditions change, for example during drought.
- **Learning by doing.** Demonstrations and practice teach more effectively than a lecture alone.
- **Leadership.** Local leaders extend the reach of the professional worker.
- **Evaluation.** Extension work should be assessed so that methods can be improved.
- **Satisfaction.** A visible benefit encourages further learning.

## Starting where people are

Extension should **begin at the level of the people**. Technical language that is clear to a veterinarian may be unclear to a livestock owner. Demonstrations, local examples and repeated contact are part of professional extension.

## From principle to programme

A result demonstration may suit a new fodder crop. A method demonstration may suit vaccination technique. A group discussion may suit a shared grazing problem. The philosophy remains constant: help people to help themselves, using knowledge that is scientifically sound and locally workable.`,
    },
  ],
};
