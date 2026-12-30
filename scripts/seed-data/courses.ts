import type { CourseSeed } from "./types";

const SUBJECT_CATEGORY = "Subject Course" as const;
const EXAM_CATEGORY = "Exam Preparation" as const;
const SUBJECT_EXAM = "BVSc & AH University Exams";
const SUBJECT_LANGUAGE = "English";
const EXAM_LANGUAGE = "English & Hindi";

export const courses: CourseSeed[] = [
  {
    slug: "veterinary-anatomy",
    title: "Veterinary Anatomy",
    shortDescription:
      "Study the structure of domestic animals, from terminology and bones to viscera, diagrams and examination topics.",
    description:
      "This course presents veterinary anatomy as a foundation for physiology, pathology, medicine and surgery. It follows the usual undergraduate sequence: anatomical language and planes, then the skeletal, articular and muscular systems, followed by the heart and vessels, the nervous system, and the digestive, respiratory, urinary and reproductive organs.\n\nSpecies comparison is included throughout, because cattle, buffalo, sheep, goats, horses, pigs, dogs and poultry share a body plan yet differ in clinically important ways. Diagrams and examination-oriented topics are used to connect named structures with their position, relations and function.",
    category: SUBJECT_CATEGORY,
    subject: "Veterinary Anatomy",
    exam: SUBJECT_EXAM,
    language: SUBJECT_LANGUAGE,
    audience:
      "BVSc & AH students preparing for university anatomy papers, and graduates who need a structured revision of gross anatomy.",
    thumbnailUrl: "/images/anatomy.webp",
    thumbnailAlt: "A mounted bovine skeleton displayed in profile against a black background in a veterinary anatomy museum.",
    pricePaise: 89900,
    syllabusVerified: true,
    validityDays: 180,
    featured: true,
    sortOrder: 1,
    objectives: [
      "Use standard anatomical terminology and describe the principal body planes.",
      "Identify the bones, joints and major muscles of domestic mammals.",
      "Describe the heart, principal vessels, and the central and peripheral nervous systems.",
      "Outline the digestive, respiratory, urinary and reproductive organs of common domestic species.",
      "Compare selected anatomical features among domestic animals and apply them to diagrams and examination questions.",
    ],
    outcomes: [
      "Explain a structure using accepted directional terms and planes.",
      "Relate bones, joints and muscles to posture, locomotion and common clinical landmarks.",
      "Trace the main pathways of the cardiovascular and nervous systems.",
      "Describe the topography of thoracic, abdominal and pelvic viscera.",
      "Recognise important species differences and present anatomical diagrams clearly.",
    ],
    syllabus: `## Foundations
Introduction and fundamentals of veterinary anatomy
Anatomical terminology and anatomical planes
## Locomotor system
Osteology: bones, classification and skeletal system
Arthrology: joints and ligaments
Myology: muscles and muscular system
## Circulatory and nervous systems
Angiology: heart and blood vessels
Neurology: central and peripheral nervous systems
## Viscera and comparative anatomy
Splanchnology: digestive, respiratory, urinary and reproductive systems
Comparative anatomy of domestic animals
Regional and special anatomy
## Diagrams and examination topics
Important anatomical diagrams and examination-oriented topics`,
    syllabusNote: "",
    features: [
      "Recorded lectures",
      "Topic-wise notes",
      "Important diagrams",
      "MCQ practice",
      "Revision tests",
    ],
    lecturesInfo:
      "Recorded lectures follow the syllabus topic by topic, with emphasis on named structures, relations and species comparison.",
    materialsInfo:
      "Topic-wise notes and important diagrams support revision of bones, joints, muscles, vessels, nerves and viscera.",
    testsInfo:
      "MCQ practice and revision tests check recall of terminology, identification and examination-oriented anatomical facts.",
    liveInfo: "",
    metaTitle: "Veterinary Anatomy",
    metaDescription:
      "Veterinary Anatomy course covering terminology, osteology, joints, muscles, vessels, nerves, viscera and comparative anatomy for BVSc study.",
    modules: [
      {
        title: "Foundations of Veterinary Anatomy",
        description: "Scope of the subject, anatomical language and the planes used to describe the body.",
        chapters: [
          { title: "Introduction to veterinary anatomy" },
          { title: "Anatomical terminology and planes" },
        ],
      },
      {
        title: "Bones, Joints and Muscles",
        description: "The skeletal framework, articulations and the muscular system.",
        chapters: [
          { title: "Osteology and the skeletal system" },
          { title: "Arthrology and myology" },
        ],
      },
      {
        title: "Heart, Vessels and Nervous System",
        description: "Angiology and the central and peripheral nervous systems.",
        chapters: [
          { title: "Angiology: heart and blood vessels" },
          { title: "Neurology: central and peripheral nervous systems" },
        ],
      },
      {
        title: "Viscera and Comparative Anatomy",
        description: "Organ systems of the body cavities, species comparison and regional anatomy.",
        chapters: [
          { title: "Splanchnology of the major viscera" },
          { title: "Comparative, regional and special anatomy" },
        ],
      },
      {
        title: "Diagrams and Examination Topics",
        description: "Diagram practice and topics commonly required in university anatomy papers.",
        chapters: [{ title: "Anatomical diagrams and examination-oriented topics" }],
      },
    ],
  },
  {
    slug: "veterinary-physiology",
    title: "Veterinary Physiology",
    shortDescription:
      "Learn how domestic animals function, from cells and blood to organ systems, rumen digestion and clinical correlations.",
    description:
      "Veterinary physiology explains how cells, tissues and organ systems maintain the internal environment of domestic animals. The course begins with general and cellular physiology, then covers blood, body fluids and haematology before moving through the cardiovascular, respiratory, digestive and renal systems.\n\nRuminant digestion, nervous and muscle physiology, endocrine control, reproduction, special senses and thermoregulation are treated as related mechanisms rather than isolated lists. Clinical correlations are used where they follow directly from the physiology, so that examination answers can link a mechanism to a sign or a laboratory finding.",
    category: SUBJECT_CATEGORY,
    subject: "Veterinary Physiology",
    exam: SUBJECT_EXAM,
    language: SUBJECT_LANGUAGE,
    audience:
      "BVSc & AH students preparing for university physiology papers, and graduates revising mechanisms for later clinical subjects.",
    thumbnailUrl: "/images/physiology.webp",
    thumbnailAlt: "A laboratory worker in a white coat looking through the eyepieces of a compound microscope.",
    pricePaise: 79900,
    syllabusVerified: true,
    validityDays: 180,
    featured: true,
    sortOrder: 2,
    objectives: [
      "Describe cell function, body-fluid compartments and the composition of blood.",
      "Explain the physiology of the heart, circulation and respiration.",
      "Outline digestion in simple-stomached animals and fermentation in the rumen.",
      "Describe renal excretion, nerve and muscle function, and endocrine regulation.",
      "Relate reproductive physiology, special senses and thermoregulation to homeostasis.",
    ],
    outcomes: [
      "Explain membrane transport, blood cells and haemostasis in standard physiological terms.",
      "Describe cardiac cycle events, blood pressure and gas exchange.",
      "Compare gastric digestion with ruminal fermentation and volatile fatty acid production.",
      "Outline nephron function, synaptic transmission and hormone action.",
      "Connect selected physiological mechanisms with straightforward clinical correlations.",
    ],
    syllabus: `## General physiology, blood and body fluids
General physiology and cellular physiology
Blood and body fluids
Haematology
## Cardiovascular and respiratory physiology
Cardiovascular physiology
Respiratory physiology
## Digestion, rumen and excretion
Digestive physiology
Physiology of rumen digestion
Renal and excretory physiology
## Nerve, muscle and endocrine control
Nervous system physiology
Muscle physiology
Endocrine physiology
## Reproduction, senses and thermoregulation
Reproductive physiology
Special senses
Thermoregulation
Important physiological mechanisms and clinical correlations`,
    syllabusNote: "",
    features: [
      "Recorded lectures",
      "Concept-based explanations",
      "Flowcharts and diagrams",
      "Study notes",
      "Topic-wise MCQs",
      "Practice examinations",
    ],
    lecturesInfo:
      "Recorded lectures present each physiological mechanism in sequence, with concept-based explanations rather than isolated definitions.",
    materialsInfo:
      "Study notes, flowcharts and diagrams summarise pathways such as the cardiac cycle, gas exchange, rumen fermentation and urine formation.",
    testsInfo:
      "Topic-wise MCQs and practice examinations check understanding of mechanisms and selected clinical correlations.",
    liveInfo: "",
    metaTitle: "Veterinary Physiology",
    metaDescription:
      "Veterinary Physiology course covering cells, blood, circulation, respiration, digestion, rumen function, kidney, nerve, endocrine and reproductive physiology.",
    modules: [
      {
        title: "Cells, Blood and Body Fluids",
        description: "General and cellular physiology, body fluids and haematology.",
        chapters: [
          { title: "General and cellular physiology" },
          { title: "Blood, body fluids and haematology" },
        ],
      },
      {
        title: "Cardiovascular and Respiratory Physiology",
        description: "Heart, circulation and gas exchange.",
        chapters: [
          { title: "Cardiovascular physiology" },
          { title: "Respiratory physiology" },
        ],
      },
      {
        title: "Digestion, Rumen Function and Excretion",
        description: "Digestive processes, ruminal fermentation and renal physiology.",
        chapters: [
          { title: "Digestive physiology and rumen digestion" },
          { title: "Renal and excretory physiology" },
        ],
      },
      {
        title: "Nerve, Muscle and Endocrine Physiology",
        description: "Excitable tissues and chemical regulation.",
        chapters: [
          { title: "Nervous system and muscle physiology" },
          { title: "Endocrine physiology" },
        ],
      },
      {
        title: "Reproduction, Senses and Thermoregulation",
        description: "Reproductive function, special senses, body temperature and clinical correlations.",
        chapters: [
          { title: "Reproductive physiology and special senses" },
          { title: "Thermoregulation and clinical correlations" },
        ],
      },
    ],
  },
  {
    slug: "animal-nutrition",
    title: "Animal Nutrition",
    shortDescription:
      "Cover nutrients, feeds, digestibility, requirements and ration formulation, with numerical problems for examination practice.",
    description:
      "Animal nutrition links the chemistry of feeds to the nutrient needs of domestic animals. The course introduces nutritional terminology and biochemistry, then treats carbohydrates, proteins, fats, minerals and vitamins as the basis for evaluating feeds and fodders.\n\nDigestive physiology, especially ruminant nutrition, leads into feed evaluation, nutrient requirements, ration formulation and balanced ration preparation. Nutritional disorders and the nutrition of cattle, buffalo, sheep, goats and poultry are included, together with numerical problems of the kind commonly set in university papers.",
    category: SUBJECT_CATEGORY,
    subject: "Animal Nutrition",
    exam: SUBJECT_EXAM,
    language: SUBJECT_LANGUAGE,
    audience:
      "BVSc & AH students preparing for university nutrition papers, and learners who need a clear path from feed composition to ration formulation.",
    thumbnailUrl: "/images/nutrition.webp",
    thumbnailAlt: "Dairy cows eating fodder at a feeding barrier",
    pricePaise: 79900,
    syllabusVerified: true,
    validityDays: 180,
    featured: true,
    sortOrder: 3,
    objectives: [
      "Define nutritional terms and outline the biochemistry of the major nutrients.",
      "Classify feeds and fodders and describe common feed resources.",
      "Explain digestive physiology relevant to nutrient use, including ruminant nutrition.",
      "Apply feed evaluation, digestibility and nutrient-requirement concepts to ration formulation.",
      "Recognise important nutritional disorders and species differences in feeding of livestock and poultry.",
    ],
    outcomes: [
      "Distinguish carbohydrates, proteins, fats, minerals and vitamins by nutritional role.",
      "Classify a feed as roughage, concentrate or supplement using standard criteria.",
      "Interpret simple digestibility and proximate-analysis information.",
      "Outline the steps used to prepare a balanced ration.",
      "Solve straightforward numerical problems on nutrients, dry matter and ration composition.",
    ],
    syllabus: `## Fundamentals and nutritional biochemistry
Introduction to animal nutrition
Nutritional terminology and fundamentals
Nutritional biochemistry
Carbohydrates, proteins and fats
Minerals and vitamins
## Feeds, fodders and digestive physiology
Feed resources and fodder crops
Classification of feeds and fodders
Digestive physiology and ruminant nutrition
## Evaluation, requirements and rations
Feed evaluation and digestibility
Nutrient requirements of domestic animals
Ration formulation
Balanced ration preparation
## Disorders, species nutrition and numerical work
Nutritional disorders
Nutrition of cattle, buffalo, sheep, goats and poultry
Important numerical problems and examination-oriented concepts`,
    syllabusNote: "",
    features: [
      "Recorded lectures",
      "Numerical problem-solving",
      "Study notes",
      "MCQ practice",
      "Revision tests",
    ],
    lecturesInfo:
      "Recorded lectures move from nutrient chemistry and feed classification to evaluation, requirements and ration formulation.",
    materialsInfo:
      "Study notes support definitions, feed classification, nutrient roles and the steps of balanced ration preparation.",
    testsInfo:
      "MCQ practice and revision tests include conceptual items and numerical problems of the type used in university papers.",
    liveInfo: "",
    metaTitle: "Animal Nutrition",
    metaDescription:
      "Animal Nutrition course covering nutrients, feeds and fodders, digestibility, requirements, ration formulation and livestock and poultry nutrition.",
    modules: [
      {
        title: "Fundamentals and Nutritional Biochemistry",
        description: "Terminology, nutrient chemistry, minerals and vitamins.",
        chapters: [
          { title: "Introduction, terminology and nutritional biochemistry" },
          { title: "Carbohydrates, proteins, fats, minerals and vitamins" },
        ],
      },
      {
        title: "Feeds, Fodders and Digestive Physiology",
        description: "Feed resources, classification and digestion, including ruminant nutrition.",
        chapters: [
          { title: "Feed resources and classification of feeds and fodders" },
          { title: "Digestive physiology and ruminant nutrition" },
        ],
      },
      {
        title: "Evaluation, Requirements and Rations",
        description: "Digestibility, nutrient requirements and balanced rations.",
        chapters: [
          { title: "Feed evaluation and digestibility" },
          { title: "Nutrient requirements, ration formulation and balanced rations" },
        ],
      },
      {
        title: "Disorders, Species Nutrition and Numerical Work",
        description: "Nutritional disorders, species feeding and examination numericals.",
        chapters: [
          { title: "Nutritional disorders and species nutrition" },
          { title: "Numerical problems and examination-oriented concepts" },
        ],
      },
    ],
  },
  {
    slug: "livestock-production-and-management",
    title: "Livestock Production and Management",
    shortDescription:
      "Study breeds, housing, feeding, breeding and routine management of cattle, buffalo, sheep, goats, swine and poultry.",
    description:
      "This course introduces livestock production as a component of agriculture and reviews the place of cattle, buffalo, sheep, goats, swine and poultry in farming systems. Indigenous and exotic breeds are considered together with the production and management practices used for each species.\n\nHousing, feeding and watering, breeding and reproductive management, care of young stock, hatchery work, farm economics, record keeping and animal welfare form the practical core of the syllabus. The emphasis is on standard management principles that can be applied on organised farms and explained in university examinations.",
    category: SUBJECT_CATEGORY,
    subject: "Livestock Production and Management",
    exam: SUBJECT_EXAM,
    language: SUBJECT_LANGUAGE,
    audience:
      "BVSc & AH students preparing for livestock production papers, and learners seeking a structured overview of farm animal management.",
    thumbnailUrl: "/images/livestock.webp",
    thumbnailAlt: "A row of Sahiwal cows resting in a concrete dairy shed, with the nearest cow lying in the foreground.",
    pricePaise: 59900,
    syllabusVerified: true,
    validityDays: 180,
    featured: false,
    sortOrder: 4,
    objectives: [
      "Explain the importance of livestock in agriculture and the broad pattern of livestock production.",
      "Identify important indigenous and exotic breeds of the major farm species.",
      "Describe production and management practices for cattle, buffalo, sheep, goats, swine and poultry.",
      "Outline housing, feeding, watering, breeding and care of young stock, including hatchery management.",
      "Discuss farm records, economics, welfare and livestock production systems.",
    ],
    outcomes: [
      "State the contribution of livestock to farm income, nutrition and draught or manure where relevant.",
      "Match selected breeds to the species and the purpose for which they are kept.",
      "Describe routine management of adult stock and of calves, heifers, piglets and chicks.",
      "Outline housing systems and the principles of feeding and watering.",
      "Explain why records, hygiene and welfare measures are part of sound farm management.",
    ],
    syllabus: `## Introduction and breeds
Introduction to livestock production
Importance of livestock in agriculture
Livestock population and distribution
Important indigenous and exotic breeds
## Cattle, buffalo and small ruminants
Cattle production and management
Buffalo production and management
Sheep production and management
Goat production and management
## Swine and poultry
Swine production and management
Poultry production and management
Poultry hatchery management
Piglet management
## Housing, feeding and breeding
Housing systems
Feeding and watering management
Breeding and reproductive management
Calf and heifer management
## Farm systems, records and welfare
Farm management and economics
Record keeping
Animal welfare and livestock production systems`,
    syllabusNote: "",
    features: [
      "Recorded lectures",
      "Breed identification materials",
      "Charts and diagrams",
      "MCQ tests",
      "Revision notes",
    ],
    lecturesInfo:
      "Recorded lectures cover each major species and the management practices that apply across housing, feeding, breeding and care of young stock.",
    materialsInfo:
      "Breed identification materials, charts, diagrams and revision notes support recognition of breeds and comparison of management systems.",
    testsInfo:
      "MCQ tests check breed identification, species management and standard farm-practice principles.",
    liveInfo: "",
    metaTitle: "Livestock Production and Management",
    metaDescription:
      "Livestock Production and Management course covering breeds, cattle, buffalo, sheep, goats, swine, poultry, housing, feeding, breeding and welfare.",
    modules: [
      {
        title: "Introduction and Breeds",
        description: "Role of livestock in agriculture, distribution and important breeds.",
        chapters: [
          { title: "Introduction, importance and distribution" },
          { title: "Indigenous and exotic breeds" },
        ],
      },
      {
        title: "Cattle, Buffalo and Small Ruminants",
        description: "Production and management of cattle, buffalo, sheep and goats.",
        chapters: [
          { title: "Cattle and buffalo production and management" },
          { title: "Sheep and goat production and management" },
        ],
      },
      {
        title: "Swine, Poultry and Young Stock",
        description: "Pig and poultry production, hatchery work and care of piglets.",
        chapters: [
          { title: "Swine production and piglet management" },
          { title: "Poultry production and hatchery management" },
        ],
      },
      {
        title: "Housing, Feeding, Breeding and Farm Systems",
        description: "Housing, nutrition on the farm, reproduction, records, economics and welfare.",
        chapters: [
          { title: "Housing, feeding, watering and reproductive management" },
          { title: "Calf and heifer management, records, economics and welfare" },
        ],
      },
    ],
  },
  {
    slug: "animal-genetics-and-breeding",
    title: "Animal Genetics and Breeding",
    shortDescription:
      "Study inheritance, population genetics, heritability, selection and breeding systems used in animal improvement.",
    description:
      "Animal genetics and breeding connects the transmission of genes with the design of livestock improvement programmes. The course begins with cell division, Mendelian inheritance, chromosomal genetics and molecular genetics, then moves to populations, allele frequencies and the Hardy-Weinberg principle.\n\nGenetic parameters, heritability, repeatability, selection methods, inbreeding, crossbreeding and quantitative genetics are treated with the numerical reasoning expected in university papers. Biotechnology is introduced only to the extent that it supports animal breeding, such as the use of molecular information alongside conventional selection.",
    category: SUBJECT_CATEGORY,
    subject: "Animal Genetics and Breeding",
    exam: SUBJECT_EXAM,
    language: SUBJECT_LANGUAGE,
    audience:
      "BVSc & AH students preparing for genetics and breeding papers, and learners who need both Mendelian principles and livestock improvement methods.",
    thumbnailUrl: "/images/genetics.webp",
    thumbnailAlt: "A reddish-brown Gir cow with a pronounced hump, long pendulous ears, and curved horns standing in profile on dry straw in an open farmyard.",
    pricePaise: 59900,
    syllabusVerified: true,
    validityDays: 180,
    featured: true,
    sortOrder: 5,
    objectives: [
      "Explain cell division and the Mendelian, chromosomal and molecular basis of inheritance.",
      "Calculate gene and genotypic frequencies and apply the Hardy-Weinberg principle.",
      "Define heritability, repeatability and related genetic parameters.",
      "Compare selection methods and breeding systems, including inbreeding and crossbreeding.",
      "Outline animal improvement programmes, quantitative genetics and relevant biotechnology applications.",
    ],
    outcomes: [
      "Solve simple monohybrid and dihybrid problems using Mendelian ratios.",
      "Estimate allele and genotype frequencies under stated assumptions.",
      "Interpret heritability as a guide to the likely response to selection.",
      "Distinguish inbreeding from crossbreeding and state a purpose of each.",
      "Describe how quantitative traits are improved in a breeding programme.",
    ],
    syllabus: `## Foundations of inheritance
Introduction to genetics
Cell division and inheritance
Mendelian genetics
Chromosomal genetics
Molecular genetics
## Population genetics
Population genetics
Hardy-Weinberg principle
Gene and genotypic frequencies
## Parameters, selection and breeding systems
Genetic parameters
Heritability
Repeatability
Selection methods
Breeding systems
Inbreeding and crossbreeding
## Improvement, quantitative genetics and biotechnology
Animal improvement programmes
Quantitative genetics
Biotechnology and its applications in animal breeding`,
    syllabusNote: "",
    features: [
      "Concept-based recorded lectures",
      "Numerical problem-solving",
      "Study materials",
      "MCQ practice",
      "Examination-oriented revision",
    ],
    lecturesInfo:
      "Concept-based recorded lectures develop inheritance, population genetics and breeding methods in a sequence suitable for university papers.",
    materialsInfo:
      "Study materials support definitions, worked frequency calculations and comparison of selection and mating systems.",
    testsInfo:
      "MCQ practice and examination-oriented revision include conceptual items and numerical problems on frequencies, heritability and selection.",
    liveInfo: "",
    metaTitle: "Animal Genetics and Breeding",
    metaDescription:
      "Animal Genetics and Breeding course covering inheritance, Hardy-Weinberg, heritability, selection, inbreeding, crossbreeding and improvement programmes.",
    modules: [
      {
        title: "Foundations of Inheritance",
        description: "Cell division, Mendelian, chromosomal and molecular genetics.",
        chapters: [
          { title: "Introduction, cell division and Mendelian genetics" },
          { title: "Chromosomal and molecular genetics" },
        ],
      },
      {
        title: "Population Genetics",
        description: "Allele frequencies and the Hardy-Weinberg principle.",
        chapters: [
          { title: "Population genetics and gene frequencies" },
          { title: "Hardy-Weinberg principle and genotypic frequencies" },
        ],
      },
      {
        title: "Parameters, Selection and Breeding Systems",
        description: "Heritability, repeatability, selection, inbreeding and crossbreeding.",
        chapters: [
          { title: "Genetic parameters, heritability and repeatability" },
          { title: "Selection methods and breeding systems" },
        ],
      },
      {
        title: "Improvement, Quantitative Genetics and Biotechnology",
        description: "Animal improvement programmes and applications of biotechnology in breeding.",
        chapters: [
          { title: "Quantitative genetics and animal improvement programmes" },
          { title: "Biotechnology in animal breeding" },
        ],
      },
    ],
  },
  {
    slug: "veterinary-extension-education",
    title: "Veterinary Extension Education",
    shortDescription:
      "Learn extension principles, communication, adoption of innovations and the role of veterinary services in rural development.",
    description:
      "Veterinary extension education is the organised communication of useful knowledge and skills to livestock owners and rural communities. The course introduces the principles and philosophy of extension, its relation to rural development, and the teaching and learning processes used with adult farmers.\n\nCommunication methods, programme planning, adoption and diffusion of innovations, livestock extension services and participatory approaches are covered in examination-oriented language. The later topics consider extension organisations, the role of veterinary professionals, and livestock-based livelihood and entrepreneurship activities.",
    category: SUBJECT_CATEGORY,
    subject: "Veterinary Extension Education",
    exam: SUBJECT_EXAM,
    language: SUBJECT_LANGUAGE,
    audience:
      "BVSc & AH students preparing for extension education papers, and learners interested in livestock advisory work and rural programmes.",
    thumbnailUrl: "/images/extension.webp",
    thumbnailAlt: "A woman dairy farmer in a red sari standing beside a buffalo and calf with a young child in a rural Indian courtyard.",
    pricePaise: 49900,
    syllabusVerified: true,
    validityDays: 180,
    featured: false,
    sortOrder: 6,
    objectives: [
      "Define veterinary extension education and state its principles and philosophy.",
      "Describe extension teaching, learning and the main methods of communication.",
      "Explain how innovations are adopted and diffused in a farming community.",
      "Outline livestock extension services and the role of veterinary professionals in rural development.",
      "Discuss participatory approaches, extension organisations and livestock-based livelihoods.",
    ],
    outcomes: [
      "Distinguish extension education from formal classroom teaching.",
      "Select a communication method suited to a stated extension purpose.",
      "List the usual stages of the adoption process.",
      "Describe the advisory role of a veterinarian in a rural setting.",
      "Explain why participation of livestock owners improves programme planning.",
    ],
    syllabus: `## Principles and rural development
Introduction to veterinary extension education
Principles and philosophy of extension
Rural development
## Teaching, learning and communication
Extension teaching and learning processes
Communication and communication methods
## Programmes, adoption and diffusion
Extension programmes
Adoption and diffusion of innovations
## Livestock services and rural roles
Livestock extension services
Role of veterinary professionals in rural development
## Organisations, participation and livelihoods
Extension organisations and institutions
Participatory approaches
Entrepreneurship and livestock-based livelihood development`,
    syllabusNote: "",
    features: [
      "Recorded lectures",
      "Short notes",
      "Important definitions",
      "MCQ practice",
      "Revision material",
    ],
    lecturesInfo:
      "Recorded lectures explain extension principles, communication, adoption and the organisation of livestock advisory work.",
    materialsInfo:
      "Short notes, important definitions and revision material support recall of principles, methods and programme terms.",
    testsInfo:
      "MCQ practice checks definitions, communication methods, adoption stages and the role of extension services.",
    liveInfo: "",
    metaTitle: "Veterinary Extension Education",
    metaDescription:
      "Veterinary Extension Education course covering principles, communication, adoption and diffusion, livestock services and rural development.",
    modules: [
      {
        title: "Principles and Rural Development",
        description: "Meaning, philosophy and the place of extension in rural development.",
        chapters: [
          { title: "Introduction, principles and philosophy of extension" },
          { title: "Rural development" },
        ],
      },
      {
        title: "Teaching, Learning and Communication",
        description: "How adults learn and how extension messages are communicated.",
        chapters: [
          { title: "Extension teaching and learning processes" },
          { title: "Communication and communication methods" },
        ],
      },
      {
        title: "Programmes, Adoption and Livestock Services",
        description: "Programme planning, diffusion of innovations and veterinary extension services.",
        chapters: [
          { title: "Extension programmes, adoption and diffusion" },
          { title: "Livestock extension services and the veterinary professional" },
        ],
      },
      {
        title: "Organisations, Participation and Livelihoods",
        description: "Institutions, participatory methods and livestock-based enterprise.",
        chapters: [
          { title: "Extension organisations and participatory approaches" },
          { title: "Entrepreneurship and livestock-based livelihoods" },
        ],
      },
    ],
  },
  {
    slug: "icar-aieea-pg-animal-science",
    title: "ICAR AIEEA PG – Animal Science Preparation",
    shortDescription:
      "A structured examination preparation programme for students preparing for the ICAR postgraduate entrance examination in Animal Science.",
    description:
      "This programme is intended for graduates preparing for the ICAR postgraduate entrance examination in Animal Science. It organises revision around the principal veterinary and animal science subjects that commonly appear in such examinations, including anatomy, physiology, nutrition, genetics and breeding, livestock production, livestock products technology and extension education.\n\nRecorded lectures, topic-wise tests, previous-year question practice, mock examinations and short notes are planned so that preparation can follow a single syllabus outline. The listed syllabus areas are proposed for structured study and should be checked against the latest official notification before relying on them as the complete examination syllabus.",
    category: EXAM_CATEGORY,
    subject: "Animal Science",
    exam: "ICAR AIEEA PG",
    language: EXAM_LANGUAGE,
    audience:
      "BVSc & AH graduates and other eligible candidates preparing for the ICAR AIEEA postgraduate examination in Animal Science.",
    thumbnailUrl: "/images/icar.webp",
    thumbnailAlt: "Three students studying at a long library table, taking notes among open books with wooden bookshelves behind them.",
    pricePaise: 149900,
    syllabusVerified: false,
    validityDays: 365,
    featured: true,
    sortOrder: 7,
    objectives: [
      "Revise the principal animal science subjects commonly required for ICAR postgraduate entrance preparation.",
      "Practise topic-wise multiple-choice questions across those subjects.",
      "Use previous-year questions to identify recurring themes and the expected level of detail.",
      "Sit full-length mock examinations under timed conditions.",
      "Use short notes, revision sessions and performance analysis to plan further study.",
    ],
    outcomes: [
      "Follow a single proposed syllabus outline covering the main Animal Science subjects.",
      "Identify weak topics from topic-wise tests and mock examinations.",
      "Apply previous-year questions as a guide to revision, without treating them as a substitute for the official syllabus.",
      "Write or select answers with attention to standard terminology and established facts.",
      "Check the latest official notification before treating any topic list as complete.",
    ],
    syllabus: `## Veterinary foundations
Veterinary Anatomy
Veterinary Physiology
Animal Nutrition
## Breeding and livestock production
Animal Genetics and Breeding
Livestock Production and Management
## Products, extension and related subjects
Livestock Products Technology
Veterinary Extension Education
Other relevant Animal Science subjects according to the applicable official examination syllabus`,
    syllabusNote:
      "The syllabus areas listed here are proposed for structured preparation and are subject to verification against the latest official notification.",
    features: [
      "Complete recorded lecture programme",
      "Weekly live doubt-clearing sessions",
      "Topic-wise MCQ tests",
      "Previous-year question practice",
      "Full-length mock examinations",
      "Revision sessions",
      "Important short notes",
      "Performance analysis",
      "English and Hindi learning support",
    ],
    lecturesInfo:
      "A recorded lecture programme covers the proposed Animal Science subjects so that revision can proceed topic by topic.",
    materialsInfo:
      "Important short notes support rapid revision of definitions, mechanisms, breeds, nutrients and examination-oriented facts.",
    testsInfo:
      "Topic-wise MCQ tests, previous-year question practice, full-length mock examinations and performance analysis are used to guide further study.",
    liveInfo:
      "Weekly live doubt-clearing sessions provide an opportunity to raise questions on recorded lectures, practice tests and syllabus topics.",
    metaTitle: "ICAR AIEEA PG Animal Science Preparation",
    metaDescription:
      "Preparation programme for ICAR AIEEA PG Animal Science, with recorded lectures, tests, previous-year practice, mocks and bilingual learning support.",
    modules: [
      {
        title: "Veterinary Foundations",
        description: "Anatomy, physiology and nutrition as foundation subjects for Animal Science preparation.",
        chapters: [
          { title: "Veterinary Anatomy and Veterinary Physiology" },
          { title: "Animal Nutrition" },
        ],
      },
      {
        title: "Breeding and Livestock Production",
        description: "Genetics, breeding and livestock production and management.",
        chapters: [
          { title: "Animal Genetics and Breeding" },
          { title: "Livestock Production and Management" },
        ],
      },
      {
        title: "Products, Extension and Related Subjects",
        description: "Livestock products, extension education and other subjects named in the official syllabus.",
        chapters: [
          { title: "Livestock Products Technology and Veterinary Extension Education" },
          { title: "Other subjects according to the official examination syllabus" },
        ],
      },
    ],
  },
  {
    slug: "upsc-animal-husbandry-veterinary-science-optional",
    title: "UPSC Animal Husbandry and Veterinary Science Optional",
    shortDescription:
      "Preparation for UPSC Civil Services aspirants taking Animal Husbandry and Veterinary Science as the optional subject.",
    description:
      "This programme is for Civil Services aspirants who choose Animal Husbandry and Veterinary Science as an optional subject. Paper I is organised around animal nutrition, physiology, genetics and breeding, livestock production and management, and veterinary anatomy with related foundational sciences. Paper II covers medicine and clinical sciences, pathology, microbiology, public health, pharmacology and toxicology, surgery and radiology, reproduction and obstetrics, and biotechnology.\n\nRecorded lectures, notes, diagrams, previous-year analysis, answer-writing practice, topic-wise questions and mock tests are planned around that two-paper structure. The syllabus areas are proposed for organised study and should be verified against the latest official UPSC notification.",
    category: EXAM_CATEGORY,
    subject: "Animal Husbandry & Veterinary Science",
    exam: "UPSC Civil Services",
    language: EXAM_LANGUAGE,
    audience:
      "UPSC Civil Services aspirants preparing Animal Husbandry and Veterinary Science as an optional subject.",
    thumbnailUrl: "/images/upsc.webp",
    thumbnailAlt: "An open textbook on a study desk",
    pricePaise: 699900,
    syllabusVerified: false,
    validityDays: 365,
    featured: true,
    sortOrder: 8,
    objectives: [
      "Organise optional-subject preparation according to the two-paper structure of the UPSC syllabus.",
      "Revise Paper I topics in nutrition, physiology, genetics, livestock production and foundational anatomy.",
      "Revise Paper II topics in medicine, pathology, microbiology, public health, pharmacology, surgery, reproduction and biotechnology.",
      "Practise previous-year questions and structured answer writing.",
      "Use mock tests, revision programmes and performance evaluation to plan further study.",
    ],
    outcomes: [
      "Map a topic to Paper I or Paper II using the proposed syllabus outline.",
      "Prepare notes that distinguish foundational science from clinical and production applications.",
      "Analyse previous-year questions for command words, scope and expected depth.",
      "Draft answers that define terms, organise points and remain within the asked topic.",
      "Verify the current official notification before treating the proposed outline as complete.",
    ],
    syllabus: `## Paper I: Animal Nutrition
Animal Nutrition
## Paper I: Animal Physiology
Animal Physiology
## Paper I: Animal Genetics and Breeding
Animal Genetics and Breeding
## Paper I: Livestock Production and Management
Livestock Production and Management
## Paper I: Veterinary Anatomy and related foundational sciences
Veterinary Anatomy and related foundational sciences
## Paper II: Veterinary Medicine and clinical sciences
Veterinary Medicine and clinical sciences
## Paper II: Veterinary Pathology
Veterinary Pathology
## Paper II: Veterinary Microbiology
Veterinary Microbiology
## Paper II: Veterinary Public Health
Veterinary Public Health
## Paper II: Veterinary Pharmacology and Toxicology
Veterinary Pharmacology and Toxicology
## Paper II: Veterinary Surgery and Radiology
Veterinary Surgery and Radiology
## Paper II: Veterinary Reproduction and Obstetrics
Veterinary Reproduction and Obstetrics
## Paper II: Biotechnology and relevant veterinary topics
Biotechnology and relevant veterinary topics`,
    syllabusNote:
      "The syllabus areas listed here are proposed for structured preparation and are subject to verification against the latest official notification.",
    features: [
      "Complete recorded lectures",
      "Detailed notes and study material",
      "Important diagrams and flowcharts",
      "Previous-year question analysis",
      "UPSC answer-writing practice",
      "Topic-wise MCQs",
      "Full-length mock tests",
      "Revision programmes",
      "Performance evaluation",
      "English and Hindi support where available",
    ],
    lecturesInfo:
      "Recorded lectures follow the two-paper optional structure, covering foundational animal sciences in Paper I and clinical and applied subjects in Paper II.",
    materialsInfo:
      "Detailed notes, study material, diagrams and flowcharts support both conceptual revision and written answers.",
    testsInfo:
      "Previous-year question analysis, topic-wise MCQs, full-length mock tests and performance evaluation are used alongside answer-writing practice.",
    liveInfo: "",
    metaTitle: "UPSC Animal Husbandry and Veterinary Science Optional",
    metaDescription:
      "UPSC optional preparation in Animal Husbandry and Veterinary Science, covering Paper I and Paper II topics, notes, mocks and answer-writing practice.",
    modules: [
      {
        title: "Paper I: Nutrition, Physiology and Genetics",
        description: "Paper I subjects covering nutrients, body function and inheritance.",
        chapters: [
          { title: "Paper I: Animal Nutrition" },
          { title: "Paper I: Animal Physiology" },
          { title: "Paper I: Animal Genetics and Breeding" },
        ],
      },
      {
        title: "Paper I: Livestock Production and Foundational Sciences",
        description: "Livestock production and veterinary anatomy with related foundational sciences.",
        chapters: [
          { title: "Paper I: Livestock Production and Management" },
          { title: "Paper I: Veterinary Anatomy and related foundational sciences" },
        ],
      },
      {
        title: "Paper II: Medicine, Pathology and Microbiology",
        description: "Clinical sciences, pathology and microbiology for Paper II.",
        chapters: [
          { title: "Paper II: Veterinary Medicine and clinical sciences" },
          { title: "Paper II: Veterinary Pathology" },
          { title: "Paper II: Veterinary Microbiology" },
        ],
      },
      {
        title: "Paper II: Public Health, Pharmacology and Surgery",
        description: "Public health, drugs and toxins, surgery and radiology.",
        chapters: [
          { title: "Paper II: Veterinary Public Health" },
          { title: "Paper II: Veterinary Pharmacology and Toxicology" },
          { title: "Paper II: Veterinary Surgery and Radiology" },
        ],
      },
      {
        title: "Paper II: Reproduction, Obstetrics and Biotechnology",
        description: "Reproduction, obstetrics and biotechnology topics relevant to the optional.",
        chapters: [
          { title: "Paper II: Veterinary Reproduction and Obstetrics" },
          { title: "Paper II: Biotechnology and relevant veterinary topics" },
        ],
      },
    ],
  },
];
