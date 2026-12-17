export const theoryBaseRevision = "9850ee574a370bc1cde59de98b394e953775b67d";
export const theoryTargetRevision = "106eb29316ccc119d56becef3eba1d23dd107cae";

export function theorySlug(value: string) {
  return value.normalize("NFKD").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase();
}

type ChapterBinding = { base: string | null; target: string | null; title: string; notes: string[] };

const bindings: ChapterBinding[] = [
  { base: "01 - vectors", target: "01 - vectors", title: "向量", notes: ["01. vector spaces", "02. vector properties", "03. norms and metrics", "04. products", "05. basis and duality"] },
  { base: "02 - matrices", target: "02 - matrices", title: "矩阵", notes: ["01. matrix properties", "02. matrix types", "03. operations", "04. linear transformations", "05. decompositions"] },
  { base: "03 - calculus", target: "03 - calculus", title: "微积分", notes: ["01. differential calculus", "02. integral calculus", "03. multivariate calculus", "04. function approximation", "05. optimisation"] },
  { base: "04 - statistics", target: "04 - statistics", title: "统计学", notes: ["01. fundamentals", "02. measures", "03. sampling", "04. hypothesis testing", "05. inference"] },
  { base: "05 - probability", target: "05 - probability", title: "概率论", notes: ["01. counting", "02. probability concepts", "03. distributions", "04. bayesian", "05. information theory"] },
  { base: "06 - machine learning", target: "06 - machine learning", title: "机器学习", notes: ["01. classical machine learning", "02. gradient machine learning", "03. deep learning", "04. reinforcement learning", "05. distributed deep learning"] },
  { base: "07 - computational linguistics", target: "07 - computational linguistics", title: "计算语言学", notes: ["01. linguistic foundations", "02. text processing and classic NLP", "03. embeddings and sequence models", "04. transformers and language models", "05. advanced text generation"] },
  { base: "08 - computer vision", target: "08 - computer vision", title: "计算机视觉", notes: ["01. image fundamentals", "02. convolutional networks", "03. object detection and segmentation", "04. vision transformers and generation", "05. video and 3D vision"] },
  { base: null, target: "09 - signal processing", title: "信号处理", notes: ["01. signals, sampling and quantisation", "02. linear systems and convolution", "03. fourier analysis and spectral estimation", "04. time-frequency analysis and wavelets", "05. digital filtering and adaptive signal processing"] },
  { base: "09 - audio and speech", target: "10 - audio and speech", title: "音频与语音", notes: ["01. digital signal processing", "02. automatic speech recognition", "03. text to speech and voice", "04. speaker and audio analysis", "05. source separation and noise"] },
  { base: null, target: "11 - cognitive science", title: "认知科学", notes: ["01. foundations of cognition", "02. perception and attention", "03. memory and learning", "04. concepts, reasoning and language", "05. decision making, agency and social cognition"] },
  { base: null, target: "12 - neuroAI", title: "神经人工智能（NeuroAI）", notes: ["01. biological neurons and neural coding", "02. brain architecture and sensory pathways", "03. neural encoding, decoding and alignment", "04. biologically plausible learning and plasticity", "05. brain-inspired AI and embodied intelligence"] },
  { base: "10 - multimodal learning", target: "13 - multimodal learning", title: "多模态学习", notes: ["01. multimodal representations", "02. vision language models", "03. image and video tokenisation", "04. cross-modal generation", "05. unified multimodal architectures"] },
  { base: "11 - autonomous systems", target: "14 - autonomous systems", title: "自主系统", notes: ["01. perception", "02. robot learning", "03. vision-language-action models", "04. self-driving", "05. space and extreme robotics"] },
  { base: "12 - graph neural networks", target: "15 - graph neural networks", title: "图神经网络", notes: ["01. geometric deep learning", "02. graph theory", "03. graph neural networks", "04. graph attention networks", "05. 3d graph networks"] },
  { base: "13 - computing and OS", target: "16 - computing and OS", title: "计算与操作系统", notes: ["01. discrete maths", "02. computer architecture", "03. operating systems", "04. concurrency and parallelism", "05. programming languages"] },
  { base: "14 - data structures and algorithms", target: "17 - data structures and algorithms", title: "数据结构与算法", notes: ["00. foundations", "01. arrays and hashing", "02. linked lists, stacks, and queues", "03. trees", "04. graphs", "05. sorting and search"] },
  { base: "15 - production software engineering", target: "18 - production software engineering", title: "生产软件工程", notes: ["01. linux and CMD", "02. git and repository management", "03. codebase design", "04. testing and quality assurance", "05. deployment and devops"] },
  { base: "16 - SIMD and GPU programming", target: "19 - CUDA and GPU programming", title: "CUDA 与 GPU 编程", notes: ["00. why C++ and how ML frameworks work", "01. hardware fundamentals"] },
  { base: null, target: "19 - CUDA and GPU programming", title: "CUDA 与 GPU 编程", notes: ["05. CUDA tutorials - vectors and statistics", "06. CUDA tutorials - matrices and sparse kernels", "07. CUDA tutorials - deep learning, RL and libraries"] },
  { base: "17 - AI inference", target: "20 - AI inference", title: "AI 推理", notes: ["01. quantisation", "02. efficient architectures", "03. serving and batching", "04. edge inference", "05. scaling and deployment"] },
  { base: "18 - ML systems design", target: "21 - ML systems design", title: "机器学习系统设计", notes: ["01. systems design fundamentals", "02. cloud computing", "03. large scale infrastructure", "04. ML systems design", "05. ML design examples"] },
  { base: null, target: "22 - AI in finance", title: "金融人工智能", notes: ["01. financial markets and data", "02. time series and forecasting", "03. algorithmic trading and execution", "04. portfolio optimisation and risk modelling", "05. fraud, credit and financial NLP"] },
  { base: null, target: "23 - molecule design", title: "分子设计", notes: ["01. molecular representations and cheminformatics", "02. property prediction and ADMET", "03. 3D equivariant models and quantum chemistry", "04. molecular docking and binding affinity", "05. generative chemistry and retrosynthesis"] },
  { base: null, target: "24 - BioAI", title: "生物人工智能（BioAI）", notes: ["01. biological foundations and genomics", "02. protein folding and structure prediction", "03. de novo protein design", "04. single-cell biology and virtual cells", "05. medical imaging and clinical AI", "06. biosensors and physiological signals"] },
  { base: null, target: "25 - quantum machine learning", title: "量子机器学习", notes: ["01. quantum computing foundations", "02. quantum gates, circuits and algorithms", "03. variational quantum circuits and training", "04. quantum kernels, neural networks and generative models", "05. barren plateaus, noise and quantum advantage"] },
  { base: null, target: "26 - neuromorphic computing", title: "神经形态计算", notes: ["01. event-driven computing and hardware bottlenecks", "02. spiking neural networks and dynamics", "03. training spiking networks", "04. neuromorphic silicon and in-memory computing", "05. neuromorphic sensors and edge applications"] }
];

export type TheoryIdentity = {
  theoryId: string;
  basePath: string | null;
  targetPath: string | null;
  translationPath: string;
  aliases: string[];
  relatedPaths: string[];
};

function pathId(path: string) {
  const [chapter, note] = path.split("/");
  return `theory/${theorySlug(chapter)}/${theorySlug(note.replace(/\.md$/, ""))}`;
}

function identity(basePath: string | null, targetPath: string | null, relatedPaths: string[] = []): TheoryIdentity {
  const theoryId = pathId(basePath ?? targetPath!);
  const targetId = targetPath ? pathId(targetPath) : null;
  return {
    theoryId, basePath, targetPath,
    translationPath: `${theoryId.split("/").slice(1).join("/")}/zh.md`,
    aliases: targetId && targetId !== theoryId ? [targetId] : [],
    relatedPaths
  };
}

const relocatedNotes = [
  ["02. ARM and NEON", "16 - computing and OS", "06. ARM and NEON"],
  ["03. x86 and AVX", "16 - computing and OS", "07. x86 and AVX"],
  ["04. GPU architecture and CUDA", "19 - CUDA and GPU programming", "02. GPU architecture and CUDA"],
  ["05. triton, TPUs and pallax", "19 - CUDA and GPU programming", "03. triton, TPUs and pallax"],
  ["06. RISC-V and embedded systems", "16 - computing and OS", "08. RISC-V and embedded systems"],
  ["07. vulkan compute and cross-platform GPU", "19 - CUDA and GPU programming", "04. vulkan compute and cross-platform GPU"]
];

const retiredNotes: Array<[string, string[]]> = [
  ["chapter 19 - applied AI/01. AI for finance.md", ["22 - AI in finance"]],
  ["chapter 19 - applied AI/02. protein design.md", ["23 - molecule design", "24 - BioAI"]],
  ["chapter 19 - applied AI/03. drug discovery.md", ["23 - molecule design"]],
  ["chapter 19 - applied AI/04. agentic systems.md", []],
  ["chapter 19 - applied AI/05. healthcare.md", ["24 - BioAI"]],
  ["chapter 20 - bleeding edge AI/01. quantum machine learning.md", ["25 - quantum machine learning"]],
  ["chapter 20 - bleeding edge AI/02. neuromorphic computing.md", ["26 - neuromorphic computing"]],
  ["chapter 20 - bleeding edge AI/03. datacentres in space.md", []],
  ["chapter 20 - bleeding edge AI/04. decentralised AI.md", []]
];

export const theoryIdentities: TheoryIdentity[] = [
  ...bindings.flatMap(binding => binding.notes.map(note => identity(
    binding.base ? `chapter ${binding.base}/${note}.md` : null,
    binding.target ? `chapter ${binding.target}/${note}.md` : null
  ))),
  ...relocatedNotes.map(([baseNote, targetChapter, targetNote]) => identity(
    `chapter 16 - SIMD and GPU programming/${baseNote}.md`, `chapter ${targetChapter}/${targetNote}.md`
  )),
  identity("chapter 20 - bleeding edge AI/05. brain machine interfaces.md", "chapter 12 - neuroAI/06. brain machine interfaces.md"),
  ...retiredNotes.map(([path, chapters]) => identity(path, null, bindings.filter(binding => chapters.includes(binding.target ?? ""))
    .flatMap(binding => binding.notes.map(note => `chapter ${binding.target}/${note}.md`))))
];

const chapterTitles = new Map(bindings.flatMap(binding => [
  ...(binding.base ? [[`chapter ${binding.base}`, binding.title] as const] : []),
  ...(binding.target ? [[`chapter ${binding.target}`, binding.title] as const] : [])
]));
chapterTitles.set("chapter 16 - SIMD and GPU programming", "SIMD 与 GPU 编程");
chapterTitles.set("chapter 19 - applied AI", "应用 AI");
chapterTitles.set("chapter 20 - bleeding edge AI", "前沿 AI");

export function theoryChapterTitle(directory: string) {
  return chapterTitles.get(directory) ?? directory.replace(/^chapter \d{2} - /, "");
}

export function createTheoryStructure(identities = theoryIdentities) {
  const byId = new Map<string, TheoryIdentity>();
  const bySource = new Map<string, TheoryIdentity>();
  for (const entry of identities) {
    for (const key of [entry.theoryId, ...entry.aliases]) {
      if (byId.has(key)) throw new Error(`Duplicate theory identifier: ${key}`);
      byId.set(key, entry);
    }
    for (const path of new Set([entry.basePath, entry.targetPath].filter((value): value is string => Boolean(value)))) {
      if (bySource.has(path)) throw new Error(`Duplicate theory source: ${path}`);
      bySource.set(path, entry);
    }
  }
  return { byId, bySource };
}

export const theoryStructure = createTheoryStructure();

export function planTheorySourceMigration(sourcePath: string) {
  const entry = theoryStructure.bySource.get(sourcePath);
  if (!entry) return null;
  return {
    theoryId: entry.theoryId,
    sourcePath,
    targetPath: entry.targetPath,
    translationPath: entry.translationPath,
    aliases: entry.aliases,
    relatedPaths: entry.relatedPaths,
    disposition: entry.targetPath === sourcePath ? "unchanged-path" : entry.targetPath ? "relocated" : "archived",
    requiresContentReview: true,
    associationApproved: false
  };
}
