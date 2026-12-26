# Product Requirements Document: AI Assessment Generator

**Document status:** Draft  
**Owner:** Product Team  
**Target users:** Educators, schools, coaching institutes, trainers, and administrators

## 1. Executive Summary

Build a web application that converts uploaded images or PDF documents into structured, editable assessments. The system will preserve the layout and question format of the source where possible, extract questions and answers, generate assessments from the extracted structure, and allow users to deliver assessments online or export a PDF with a separate answer key.

When no source file is supplied, the application will search the web for trustworthy supporting material and generate a new sample paper for a specified topic, grade or level, language, difficulty, and question mix.

## 2. Problem Statement

Creating assessment papers manually is repetitive and time-consuming. Existing formats may exist only as scanned PDFs or images, making it difficult to reuse their structure or convert them into digital tests. Educators also need a fast way to create topic-based sample papers when no source material is available.

## 3. Goals

- Convert supported PDF and image files into accurate assessment drafts.
- Preserve source assessment format, including sections, question types, marks, numbering, instructions, and page layout.
- Allow users to search the web and generate topic-based sample papers.
- Support online assessment-taking and downloadable PDFs.
- Generate and separate answer keys from assessment question papers.
- Provide editable, reviewable, exportable, and reusable assessment templates.

## 4. Non-Goals

- Automated grading of handwritten answers with the first release.
- Live proctoring or continuous exam monitoring.
- A learning management system.
- Direct integration with every school information system.
- Guaranteeing one-hundred-percent visual fidelity for all scanned documents.

## 5. Target Users

### 5.1 Primary personas

- **Educator:** Uploads an existing paper, reviews extracted questions, edits content, and assigns the assessment.
- **Test administrator:** Configures online tests, manages sections and timing, and reviews submissions.
- **Coaching institute operator:** Generates repeated sample papers for courses and publishes PDFs.

### 5.2 Secondary personas

- **Student:** Completes a published online assessment and receives feedback when enabled.
- **System administrator:** Configures users, permissions, retention policies, and integrations.

## 6. User Stories

1. As an educator, I want to upload a PDF or image so that the system can generate an assessment automatically.
2. As an educator, I want the generated assessment to preserve the source's sections, numbering, question types, and marks.
3. As an educator, I want to save a source format as a reusable template.
4. As an educator, I want to generate a sample paper by topic when I do not have a source file.
5. As an educator, I want to add or remove questions and edit every generated field before publishing.
6. As an administrator, I want generated materials to include source citations or supporting references.
7. As a student, I want to take an assessment online with clear instructions and progress saving.
8. As an educator, I want to download the question paper and answer key as separate PDFs.
9. As an educator, I want to export question papers without answers or solutions.
10. As an educator, I want to reuse, duplicate, and version an assessment.

## 7. Functional Requirements

### 7.1 Source upload

- Accept PDF, JPG, JPEG, PNG, and optionally TIFF and WebP files.
- Support drag-and-drop and file picker uploads.
- Enforce configurable file size, page count, and image dimension limits.
- Scan and validate files before processing.
- Process multi-page PDFs and image sets as a single assessment.
- Display upload progress, extraction progress, warnings, and processing errors.
- Allow the user to choose OCR language and page orientation when automatic detection is uncertain.

### 7.2 PDF and image assessment extraction

- Extract text, questions, options, instructions, headers, footers, section titles, numbering, and marks.
- Classify questions into supported types:
  - Multiple choice
  - True or false
  - Short answer
  - Long answer
  - Fill in the blanks
  - Matching
  - Numeric answer
  - Comprehension or passage-based questions
- Identify and preserve:
  - Question and sub-question hierarchy
  - Section order
  - Section and question instructions
  - Marks or marks allocation
  - Page breaks
  - Grouped options
  - Images, diagrams, tables, formulas, and captions
- Store extracted data and original source assets as separate, linked records.
- Present an editable review screen with the extracted output side-by-side with source pages.
- Let users accept, reject, merge, split, reorder, or reclassify extracted questions.

### 7.3 Format storage

- Store an extracted assessment format as a reusable template.
- The format must include:
  - Page size and orientation
  - Margins and column layout
  - Header and footer
  - Font and visual style
  - Section structure
  - Question and option numbering
  - Marks presentation
  - Instructions and section break placement
- Store format separately from question content.
- Support creating new assessments from a saved template.
- Support applying a template to extracted or generated content.
- Track template name, owner, organization, version, and creation date.
- Allow duplicate, rename, update, and archive operations.

### 7.4 Assessment generation

- Generate an editable assessment by combining extracted content with user-selected parameters.
- Support:
  - Topic or subject
  - Grade or difficulty level
  - Language
  - Duration
  - Total marks
  - Number of questions
  - Question-type mix
  - Section count
  - Optional Bloom's Taxonomy or learning objective distribution
  - Randomization rules
- Recalculate section totals and overall totals when content changes.
- Prevent duplicate questions across a newly generated paper unless explicitly allowed.
- Flag ambiguous, unsupported, or potentially inaccurate generated content for review.

### 7.5 Topic-based generation without a source

- Allow users to enter a topic and generation parameters without uploading a file.
- Search the internet for relevant public, authoritative, and recent supporting material.
- Restrict source selection based on configurable domain and source-quality rules.
- Extract key facts and use them as generation context.
- Generate an original sample paper rather than copying source text.
- Attach a source/citation list to generated metadata.
- Clearly distinguish cited facts from model-generated explanations and deductions.
- Do not present unverified web information as fact.
- Allow administrators to disable online search for a tenant or enforce approved domains.

### 7.6 Answer and solution generation

- Generate answer keys for objective questions, short answers, numeric answers, and supported subjective answers.
- Show answers in a separate answer-key document.
- Support educator review and editing of generated answers and solutions.
- Calculate exact, partial, or rubric-based scoring only for supported question types.
- Include point-wise model answers for subjective questions.

### 7.7 Online assessment-taking

- Publish assessments with start and end dates.
- Support full-screen mode, timed mode, and section navigation.
- Save responses automatically and resume interrupted attempts.
- Support submission confirmation and prevent accidental duplicate submissions.
- Generate a submission record for every attempt.
- Support auto-grading for supported question types.
- Support manual grading for subjective answers.
- Show configured result and feedback timing after submission.
- Prevent answer viewing until the instructor permits it, where configured.
- Support per-assessment access rules and expiry.

### 7.8 PDF generation

- Generate a question paper PDF containing questions only.
- Generate a separate answer-key PDF containing answers and solutions.
- Optionally generate a combined PDF for educator use.
- Preserve the saved format and template as closely as the rendering engine supports.
- Include assessment title, instructions, duration, total marks, page numbers, headers, footers, and section totals.
- Support language-specific fonts and special characters.
- Provide high-quality, print-ready output.
- Prevent answers from appearing in the question-paper PDF.
- Support PDF preview before download.

### 7.9 Editing and publishing

- Allow final assessment editing after extraction or generation.
- Support duplicate, save draft, archive, and delete actions.
- Maintain assessment versions.
- Record a complete audit history of content and settings changes.
- Export/import an assessment as a validated structured format.

## 8. End-to-End User Flows

### 8.1 Upload an existing assessment

1. User opens **Create Assessment**.
2. User uploads one PDF or multiple images.
3. System validates the source and begins OCR/extraction.
4. System identifies sections, questions, formats, and answer areas.
5. User reviews extracted content against source pages.
6. User edits questions, marks, or structure.
7. User optionally saves the detected format as a template.
8. System generates answer suggestions or uses an existing answer key.
9. User publishes the assessment online or exports PDFs.

### 8.2 Generate from a topic

1. User selects **Create from Topic**.
2. User enters the topic and generation parameters.
3. User optionally enables web search and sets source constraints.
4. System retrieves and ranks supporting sources.
5. System generates questions and a format.
6. User reviews sources, questions, and answers.
7. User edits, saves, publishes, or exports the assessment.

### 8.3 Take and review an assessment

1. Student opens a valid assessment link.
2. System validates access and starts the attempt.
3. Student answers questions while the system periodically saves progress.
4. Student submits the attempt.
5. System grades supported questions automatically.
6. Educator manually reviews subjective answers if required.
7. System applies publication settings and makes results or feedback available.

## 9. System Design Requirements

- A source-processing pipeline should separate upload, validation, OCR, structure detection, content normalization, answer generation, and rendering.
- Store source files, generated text, page images, templates, assessments, attempts, and export files with stable identifiers.
- Use asynchronous processing for extraction and generation.
- Track jobs and permit retry or cancellation.
- Expose processing status and meaningful partial success to the user.
- Prevent processing failures from removing previously generated or edited data.
- Log source URLs, generated source citations, prompts, model versions, and processing jobs for auditability.
- Use encrypted storage and encrypted transport.
- Apply organization-level access controls to all assessment artifacts.

## 10. AI and Content Quality Requirements

- OCR confidence must be recorded at the page, block, and question level.
- Low-confidence text must be visibly flagged for human review.
- Generated content must preserve source facts and not add unsupported options or answers.
- Topic-based generation must include source citations and source URLs.
- The system must reject source material that is not extractable or contains unsafe or unsupported content.
- Answer generation must indicate whether an answer is source-derived or generated.
- Subjective grading must include a confidence score and require educator review for ambiguous results.
- Sensitive or personal information in uploaded files must be handled according to tenant policies.

## 11. Search and Source Requirements

- Web search must support language, region, topic, and recency filters.
- Search results must be ranked by relevance and source authority.
- The application must support citation formatting and source display.
- The system must exclude or allowlist domains according to organization policy.
- The system must not copy complete articles or reproduce paywalled content.
- Source access and retention must comply with applicable licensing and terms.

## 12. User Interface Requirements

- Responsive web interface for desktop, tablet, and mobile use.
- Clear upload and processing states.
- Side-by-side source and extracted assessment review.
- Drag-and-drop question and section ordering.
- Consistent editors for question text, options, answers, marks, and images.
- PDF preview with page navigation.
- Accessible controls that follow WCAG 2.2 AA.
- Keyboard navigation and screen-reader-compatible labels.
- Loading, empty, warning, retry, and error states.

## 13. Security and Privacy Requirements

- Authentication and role-based authorization.
- Organization and tenant data isolation.
- Encryption in transit and at rest.
- Configurable file retention and deletion.
- Audit logs for upload, edit, publish, attempt, export, and answer-key access.
- Admin control over web search and approved sources.
- Malware scanning before file processing.
- Signed, time-limited URLs for downloads and submissions.
- Export history and assessment access logging.

## 14. Non-Functional Requirements

| Requirement | Target |
|---|---|
| PDF upload processing | 95% of files up to 20 pages complete within 2 minutes |
| Image upload processing | 95% of up to 20 images complete within 90 seconds |
| Online save | Response saved within 2 seconds in normal network conditions |
| PDF preview generation | 95th percentile under 15 seconds |
| Availability | 99.9% monthly uptime excluding planned maintenance |
| Concurrent online attempts | Support 10,000 active attempts at launch |
| File size | Configurable; default maximum 25 MB per file |
| OCR accuracy | High-confidence text accuracy of at least 98% for clean documents |
| Data retention | Configurable per tenant |

Targets should be verified in a performance and quality pilot before release.

## 15. Analytics

- Upload completion and extraction success rate.
- OCR and review correction rates.
- Average time to publish an assessment.
- Template reuse rate.
- Topic-based paper generation usage.
- Search-to-source-to-generation success rate.
- Online submission completion rate.
- PDF download count.
- Question type distribution.
- Auto-grading versus manual-grading usage.
- Model, OCR, and extraction failure rates.

## 16. Acceptance Criteria

1. A user can upload a PDF or supported image set and receive an editable assessment draft.
2. The draft identifies sections, questions, options, instructions, and marks from a clean source with measurable OCR confidence.
3. The source format can be saved and reused for a new assessment.
4. The format can control PDF layout, numbering, sections, and marks presentation.
5. A user can generate a sample paper from a topic without uploading a source.
6. Topic-based generation includes supporting source references and allows source search to be disabled or restricted.
7. A student can start, save, resume, and submit an online assessment.
8. Supported questions are auto-graded and subjective questions can be manually graded.
9. The system exports a question-paper PDF that excludes answers.
10. The system exports a separate answer-key PDF.
11. Exported PDFs show correct numbering, marks, instructions, total marks, and page layout.
12. Low-confidence extraction is identified and cannot be silently accepted as correct.
13. Unauthorized users cannot access source files, assessments, answer keys, attempts, or exports.

## 17. MVP Scope

### MVP

- PDF and image upload
- OCR and basic question structure extraction
- Editable assessment draft
- Template and format storage
- Topic-based sample paper generation
- Web search with citations
- Objective and short-answer answer keys
- Online assessment-taking
- Separate question and answer PDF downloads

### Post-MVP

- Advanced visual layout fidelity
- Handwritten answer grading
- Matching and comprehension-specific grading tools
- Live proctoring
- LMS integrations
- Mobile applications
- Advanced learning-analytics dashboards
- Bulk assessment generation
- Automated Bloom's Taxonomy classification

## 18. Dependencies and Risks

| Risk | Mitigation |
|---|---|
| Low-quality scans produce incorrect extraction | OCR confidence flags, source comparison, and mandatory review |
| Layout fidelity varies across documents | Template editor and standardized fallback rendering |
| Generated answers contain unsupported claims | Citation tracing, answer review, and confidence indicators |
| Copyright or licensing constraints | Use public and authorized sources only; provide source attribution |
| Web content changes or becomes unavailable | Snapshot relevant source metadata and retain citations |
| Large files overload processing | Queueing, limits, retry policies, and asynchronous processing |
| Online submissions are lost during a network failure | Local draft state and server-side autosave |
| PDF exports reveal answers | Separate document pipelines and export validation tests |

## 19. Release Metrics

- At least 90% extraction acceptance for clean, machine-readable PDFs in pilot testing.
- At least 80% user satisfaction with format preservation for supported templates.
- 95% successful online submission completion.
- Less than 1% of exports containing incorrect answer disclosure.
- Median time to publish a source-based assessment below 15 minutes.

## 20. Open Questions

1. Which education systems and curriculum frameworks must the first release support?
2. What PDF, image, size, and page limits are appropriate for the target deployment?
3. Should answer-key storage be restricted to educators and administrators?
4. Which question types require automatic grading in the MVP?
5. Are there approved search engines or source domains?
6. Must assessments support regional languages, formulas, and right-to-left content?
7. Is there a preferred OCR, search, AI, or document-rendering vendor?
