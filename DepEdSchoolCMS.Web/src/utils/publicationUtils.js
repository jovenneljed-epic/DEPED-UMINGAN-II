export const PUBLICATION_TYPES = [
  { id: 'Research Paper', label: '🔬 Research Paper' },
  { id: 'Action Research', label: '📘 Action Research' },
  { id: 'District Journal / Newsletter', label: '📰 District Journal / Newsletter' },
  { id: 'Policy Brief / Position Paper', label: '📜 Policy Brief / Position Paper' },
  { id: 'Monograph / Learning Compendium', label: '📖 Monograph / Learning Compendium' },
  { id: 'District Memo / Handbook', label: '📢 District Memo / Handbook' },
  { id: 'Feature Article / Column', label: '✍️ Feature Article / Column' }
];

export const PUBLICATION_STARTER_TEMPLATES = [
  {
    id: 'action-research',
    label: '📘 Action Research',
    pubType: 'Action Research',
    issueRef: 'BERF / District Research Series 2026',
    tags: 'Action Research, Literacy, Instruction',
    titlePrefix: 'District Action Research: ',
    summaryTemplate:
      'Background & Rationale:\n\nMethodology / Intervention:\n\nKey Findings & Impact on Learners:'
  },
  {
    id: 'newsletter',
    label: '📰 Newsletter / Journal',
    pubType: 'District Journal / Newsletter',
    issueRef: 'Vol. 1, Issue 1 (SY 2026-2027)',
    tags: 'UMINGAN DISTRICT II, Education Digest, Highlights',
    titlePrefix: 'UMINGAN DISTRICT II Education Digest: ',
    summaryTemplate:
      'Editorial Note from the Office of the Public Schools District Supervisor:\n\nFeatured School Initiatives & Best Practices:'
  },
  {
    id: 'policy-brief',
    label: '📜 Policy Brief',
    pubType: 'Policy Brief / Position Paper',
    issueRef: 'Supervisory Brief No. 2026-01',
    tags: 'Educational Leadership, Governance, DepEd Order',
    titlePrefix: 'Supervisory Policy Brief: ',
    summaryTemplate:
      'Executive Summary:\n\nSupervisory Observations & Recommendations for School Heads:'
  },
  {
    id: 'ai-monograph',
    label: '🤖 AI & Digital Monograph',
    pubType: 'Monograph / Learning Compendium',
    issueRef: 'Digital Innovation Monograph 2026',
    tags: 'AI Classroom, Digital Transformation, Pedagogical Innovation',
    titlePrefix: 'Digital & AI Classroom Monograph: ',
    summaryTemplate:
      'Overview of Digital Classroom Integration Standards & Instructional Applications across UMINGAN DISTRICT II:'
  }
];

export const serializePublicationDescription = ({
  pubType = 'Research Paper',
  author = '',
  coAuthors = '',
  issueRef = '',
  publishDate = '',
  tags = [],
  summary = ''
}) => {
  const cleanTags = Array.isArray(tags)
    ? tags.map((t) => String(t).trim()).filter(Boolean)
    : String(tags || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

  return JSON.stringify({
    __psdsPub: 1,
    pubType: String(pubType || 'Research Paper').trim(),
    author: String(author || '').trim(),
    coAuthors: String(coAuthors || '').trim(),
    issueRef: String(issueRef || '').trim(),
    publishDate: String(publishDate || '').trim(),
    tags: cleanTags,
    summary: String(summary || '').trim()
  });
};

export const parsePublicationDescription = (rawDescription = '', fallbackPost = {}) => {
  const raw = String(rawDescription || '').trim();
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.__psdsPub) {
        return {
          isStructured: true,
          pubType: parsed.pubType || 'Research Paper',
          author: parsed.author || '',
          coAuthors: parsed.coAuthors || '',
          issueRef: parsed.issueRef || '',
          publishDate:
            parsed.publishDate ||
            (fallbackPost?.created_at ? String(fallbackPost.created_at).slice(0, 10) : ''),
          tags: Array.isArray(parsed.tags) ? parsed.tags : [],
          summary: parsed.summary || ''
        };
      }
    } catch {
      // Fallback to plain text if non-JSON description
    }
  }

  return {
    isStructured: false,
    pubType: 'Publication',
    author:
      String(fallbackPost?.school_id || '').toUpperCase() === 'DISTRICT'
        ? 'Office of the PSDS • UMINGAN DISTRICT II'
        : '',
    coAuthors: '',
    issueRef: '',
    publishDate: fallbackPost?.created_at ? String(fallbackPost.created_at).slice(0, 10) : '',
    tags: [],
    summary: raw
  };
};

export const getPublicationAttachmentInfo = (fileUrl = '') => {
  const url = String(fileUrl || '').trim();
  if (!url) return { kind: 'none', url: '' };
  if (url.startsWith('data:image/') || /\.(jpeg|jpg|gif|png|webp)(\?|#|$)/i.test(url)) {
    return { kind: 'image', url };
  }
  if (
    url.startsWith('data:application/pdf') ||
    url.startsWith('data:application/') ||
    /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|zip)(\?|#|$)/i.test(url)
  ) {
    return {
      kind: 'document',
      url,
      isPdf: url.startsWith('data:application/pdf') || /\.pdf(\?|#|$)/i.test(url)
    };
  }
  return { kind: 'link', url };
};
