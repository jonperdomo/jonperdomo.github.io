export const bioinformaticsProjects = [
  {
    id: 'arpa-h-poseidon',
    title: 'ARPA-H POSEIDON: Cancer Detection via Urine Transcriptomics',
    description: 'Lead transcriptomics analysis for multi-institutional ARPA-H POSEIDON program developing an at-home urine test to detect 30+ Stage I solid tumors.',
    technologies: ['R', 'Python', 'Snakemake', 'RNA-seq', 'Machine Learning'],
    highlights: [
      'Multi-institutional collaboration (Pitt, Carnegie Mellon, Ginkgo Bioworks)'
    ],
    links: {
      website: 'https://arpa-h.gov/explore-funding/programs/poseidon'
    }
  },
  {
    id: 'contextsv',
    title: 'ContextSV: Structural Variant Detection with Genomic Context',
    description: 'A structural variant (SV) caller integrating alignment evidence with copy-number predictions from coverage and ancestry-specific SNV allele frequencies to detect large, potentially disease-relevant variants missed by standard tools.',
    technologies: ['C++', 'Python', 'Machine Learning', 'vcftools', 'samtools'],
    highlights: [
      'Published in NAR Genomics and Bioinformatics (2026)',
      'Integrates alignment evidence with copy number predictions from coverage and ancestry-specific SNV allele frequency predictions',
      'Benchmarked on both real and simulated long-read whole-genome and paired tumor-normal reference datasets',
      'Open-source',
      'NEBEC Young Scientist Award (2023)',
      'Invited speaker at NHGRI and NEBEC'
    ],
    links: {
      paper: 'https://doi.org/10.1093/nargab/lqag108',
      github: 'https://github.com/WGLab/ContextSV'
    }
  },
  {
    id: 'longreadsum',
    title: 'LongReadSum: Long-Read Sequencing QC Tool',
    description: 'A fast and flexible quality control and signal summarization tool for long-read sequencing workflows. Enables rapid quality assessment and characterization of sequencing data.',
    technologies: ['C++', 'Python', 'Bioinformatics'],
    highlights: [
      'Published in Computational and Structural Biotechnology Journal (2025)',
      'Comprehensive QC metrics for long-read data',
      'Compatible with PacBio and Oxford Nanopore'
    ],
    links: {
      paper: 'https://doi.org/10.1016/j.csbj.2025.01.019',
      github: 'https://github.com/WGLab/LongReadSum'
    }
  },
  {
    id: 'long-read-survey',
    title: 'Survey of Long-Read Structural Variant Algorithms',
    description: 'Co-authored comprehensive survey of algorithms for structural variant detection from long-read sequencing data. Provides guidance on technology and algorithm selection.',
    technologies: ['Review', 'Analysis'],
    highlights: [
      'Published in Nature Methods (2023)',
      'Comprehensive algorithm comparison',
      'Practical guidance for method selection',
      'Resource for SV analysis community'
    ],
    links: {
      paper: 'https://doi.org/10.1038/s41592-023-01932-w'
    }
  },
  {
    id: 'sonovol-platform',
    title: 'High-Resolution Ultrasound Imaging Platform',
    description: 'Co-authored development of novel ultrasound volume imaging platform for preclinical research at SonoVol, Inc., a startup company. Built imaging software (Python, C++) for automated 3D ultrasound acquisition and processing.',
    technologies: ['Python', 'C++', 'Software Architecture', 'Image Processing'],
    highlights: [
      'Published in Review of Scientific Instruments (2018)',
      'Platform acquired as part of SonoVol\'s acquisition by PerkinElmer/Revvity (2022)',
      'Applications in cancer, liver disease, and radiotherapy imaging'
    ],
    links: {
      paper: 'https://doi.org/10.1063/1.5026430'
    }
  }
];

export const bioinformaticsSkills = {
  languages: ['Python', 'C++', 'Bash', 'R'],
  tools: ['samtools', 'bcftools', 'vcftools', 'GATK', 'minimap2', 'IGV', 'UCSC Genome Browser'],
  pipelines: ['Snakemake', 'GitHub'],
  databases: ['gnomAD', 'ANNOVAR', 'TCGA', 'GTEx', 'SRA/GEO', 'Human Cell Atlas'],
  analysis: ['structural variant calling', 'copy number analysis', 'long-read QC', 'variant interpretation', 'ML-based variant prioritization', 'RNA-seq analysis'],
  visualization: ['R/ggplot2', 'Python/matplotlib', 'IGV', 'custom dashboards']
};

