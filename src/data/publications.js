export const publications = [
  {
    id: 'contextsv',
    title: 'Long-read based detection of large copy number variants using the ContextSV structural variant caller',
    authors: 'Perdomo, J.E., Ahsan, M.U., Akoto, J., Bauer, J., Akizu, N., Wang, K.',
    journal: 'NAR Genomics and Bioinformatics',
    year: 2026,
    volume: '8(3)',
    pages: 'lqag108',
    doi: '10.1093/nargab/lqag108',
    impact: 'Peer-reviewed methodology paper',
    description: 'Presents ContextSV, an SV caller integrating copy number evidence and gnomAD with a trained ML classifier to improve sensitivity for disease-relevant variants.',
    keywords: ['structural variants', 'copy number variants', 'long-read sequencing', 'machine learning', 'bioinformatics tools'],
    link: '#'
  },
  {
    id: 'longreadsum',
    title: 'LongReadSum: a fast and flexible QC and signal summarization tool for long-read sequencing data',
    authors: 'Perdomo, J.E., Ahsan, M.U., Liu, Q., Fang, L., Wang, K.',
    journal: 'Computational and Structural Biotechnology Journal',
    year: 2025,
    volume: '27',
    pages: '556-563',
    doi: '10.1016/j.csbj.2025.01.019',
    impact: 'Peer-reviewed methodology paper',
    description: 'Comprehensive QC tool for long-read sequencing workflows, enabling rapid quality assessment and signal summarization.',
    keywords: ['long-read sequencing', 'quality control', 'bioinformatics tools'],
    link: '#'
  },
  {
    id: 'kolf2.1j',
    title: 'KOLF2.1J iPSCs carry CNVs associated with neurodevelopmental disorders',
    authors: 'Gracia-Diaz, C., Perdomo, J.E., et al.',
    journal: 'Cell Stem Cell',
    year: 2024,
    volume: '31(3)',
    pages: '288-289',
    doi: '10.1016/j.stem.2024.02.007',
    impact: 'High-impact cell biology publication',
    description: 'Identifies neurodevelopmental disorder-associated copy number variants in a widely used reference iPSC line.',
    keywords: ['iPSC', 'copy number variants', 'neurodevelopmental disorders'],
    link: '#'
  },
  {
    id: 'svsurvey',
    title: 'A survey of algorithms for the detection of genomic structural variants from long-read sequencing data',
    authors: 'Ahsan, M.U., Liu, Q., Perdomo, J.E., Fang, L., Wang, K.',
    journal: 'Nature Methods',
    year: 2023,
    volume: '20(8)',
    pages: '1143-1158',
    doi: '10.1038/s41592-023-01932-w',
    impact: 'High-impact methodology survey',
    description: 'Comprehensive survey of algorithms for structural variant detection from long-read sequencing, benchmarking approaches and applications.',
    keywords: ['structural variants', 'long-read sequencing', 'algorithms', 'survey'],
    link: '#'
  },
  {
    id: 'sonovol',
    title: 'A new preclinical ultrasound platform for widefield 3D imaging of rodents',
    authors: 'Czernuszewicz, T.J., Papadopoulou, V., Rojas, J.D., Rajamahendiran, R.M., Perdomo, J.E., et al.',
    journal: 'Review of Scientific Instruments',
    year: 2018,
    volume: '89(7)',
    doi: '10.1063/1.5026430',
    impact: 'Technical instrumentation paper',
    description: 'Development and validation of novel ultrasound volume imaging platform for preclinical research applications.',
    keywords: ['ultrasound imaging', 'instrumentation', 'preclinical imaging'],
    link: '#'
  }
];

export const getFeaturedPublications = () => publications.slice(0, 3);
export const getAllPublications = () => publications;
