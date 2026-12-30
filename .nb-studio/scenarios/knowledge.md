---
function: Knowledge spaces and documents
---

```json
[
  {
    "key": "knowledge.long-document",
    "title": "An administrator indexes a collection containing an oversized document",
    "expected": "The oversized document is marked as failed while other documents continue to be indexed."
  },
  {
    "key": "knowledge.rebuild-stopped",
    "title": "An administrator diagnoses a rebuild stopped by invalid credentials, exhausted quota, or a missing vector extension",
    "expected": "The rebuild stops and keeps showing the reason until the administrator intervenes."
  },
  {
    "key": "knowledge.browse",
    "title": "A reader finds a document in an accessible space",
    "expected": "The reader can open the selected document and see its title and content.",
    "permission": true
  },
  {
    "key": "knowledge.search",
    "title": "A reader searches knowledge by a distinctive phrase",
    "expected": "The matching accessible document appears in the results.",
    "permission": true
  },
  {
    "key": "knowledge.private-space",
    "title": "A reader opens a restricted knowledge space",
    "expected": "A reader granted access sees the permitted document and a reader outside the grant cannot find or open it.",
    "permission": true
  },
  {
    "key": "knowledge.create-folder",
    "title": "An editor creates a folder in a knowledge space",
    "expected": "The named folder appears under the selected parent.",
    "permission": true
  },
  {
    "key": "knowledge.create-document",
    "title": "An editor creates a knowledge document",
    "expected": "The space lists the document with the saved content.",
    "permission": true
  },
  {
    "key": "knowledge.upload-document",
    "title": "An editor creates a document from a file",
    "expected": "The space lists the new document with the uploaded file available.",
    "permission": true
  },
  {
    "key": "knowledge.edit",
    "title": "An editor updates a document",
    "expected": "The document opens with the revised title and content. An agent acting for the editor cannot edit or manage the document, even when it may propose changes.",
    "permission": true
  },
  {
    "key": "knowledge.move",
    "title": "An editor moves a document",
    "expected": "The document appears under the destination folder within its allowed space.",
    "permission": true
  },
  {
    "key": "knowledge.replace-file",
    "title": "An editor replaces the file associated with a document",
    "expected": "Downloading the document returns the updated file.",
    "permission": true
  },
  {
    "key": "knowledge.reparse",
    "title": "An editor requests parsing for an uploaded document",
    "expected": "The document shows updated extracted content when parsing completes. For PPTX files, slide sections appear in order and include text from grouped shapes and table cells. Compatibility fallbacks do not duplicate text, and presentations without slides finish parsing with empty content.",
    "permission": true
  },
  {
    "key": "knowledge.reindex",
    "title": "An editor requests indexing for a document",
    "expected": "The document's indexing status reflects the requested run.",
    "permission": true
  },
  {
    "key": "knowledge.demo-index-status",
    "title": "A demo visitor checks a document's indexing status",
    "expected": "The knowledge space and the open document show current indexing status without a refresh error.",
    "permission": true
  },
  {
    "key": "knowledge.verify",
    "title": "An authorized reviewer verifies a document",
    "expected": "The document shows the recorded verification.",
    "permission": true
  },
  {
    "key": "knowledge.archive",
    "title": "An editor archives a document",
    "expected": "The archived document disappears from active browsing results.",
    "permission": true
  },
  {
    "key": "knowledge.restore",
    "title": "An editor restores an archived document",
    "expected": "The document is visible in active browsing again.",
    "permission": true
  },
  {
    "key": "knowledge.permission-scopes",
    "title": "An administrator compares knowledge permission scopes",
    "expected": "The tooltips for Read, Propose, Edit, and Manage access distinguish all spaces from related spaces.",
    "permission": true
  },
  {
    "key": "knowledge.permissions",
    "title": "An administrator changes who can access a knowledge document",
    "expected": "Only the specified readers can open the document, even after the administrator reopens Permissions and saves the settings shown without changing them.",
    "permission": true
  },
  {
    "key": "knowledge.version",
    "title": "A reader opens a previous version of a document",
    "expected": "The selected version displays its original saved content.",
    "permission": true
  },
  {
    "key": "knowledge.chunking",
    "title": "An administrator changes how documents are split for indexing",
    "expected": "Knowledge settings show the saved chunking options after refresh.",
    "permission": true
  },
  {
    "key": "knowledge.invalid-index-revision",
    "title": "An administrator submits a malformed revision when saving indexing settings, rebuilding, or retrying",
    "expected": "Each API request returns HTTP 400 and identifies expectedRevision as the invalid field."
  },
  {
    "key": "knowledge.indexing-settings",
    "title": "An administrator changes global knowledge indexing settings",
    "expected": "When indexing is enabled, a manager sees the saved configuration after reload. A key with Read can inspect settings without the Knowledge page but cannot change them; a key also given Manage can.",
    "permission": true
  },
  {
    "key": "knowledge.rebuild-index",
    "title": "An administrator requests a knowledge index rebuild",
    "expected": "After a temporary document failure clears, the rebuilt index becomes available with all documents indexed.",
    "permission": true
  },
  {
    "key": "knowledge.first-index-failure",
    "title": "An administrator diagnoses a failed first indexing run",
    "expected": "With no serving index and document retries exhausted, the indexing page shows Unavailable and the failure reason.",
    "permission": true
  },
  {
    "key": "knowledge.retry-index",
    "title": "An administrator retries an unsuccessful indexing run",
    "expected": "The failed document is scheduled for another indexing attempt.",
    "permission": true
  },
  {
    "key": "knowledge.resume-chunking",
    "title": "An administrator resumes a space update after a document could not be processed",
    "expected": "The space stays marked for reprocessing until a restart successfully processes the remaining document."
  },
  {
    "key": "knowledge.agent-edit-grant",
    "title": "An administrator lets an agent edit knowledge",
    "expected": "An agent proposes changes at most, including one that follows the current user who may edit. After Edit knowledge is checked in its custom actions, it edits, archives and restores documents where the person it works for may edit, and is refused elsewhere. Changing who may access a document also needs Manage knowledge, which asks for confirmation.",
    "permission": true
  }
]
```
