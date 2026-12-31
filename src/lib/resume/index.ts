import { parseCsv } from "@/lib/csv-parser";
import RESUME_TEMPLATES_HTML from "./templates.html";
import { readWideResumeRows, type ResumeRow } from "./wide-format";
import { safePhotoSrc } from "./photo";
import { withResumeHeader } from "./normalize";
import { hasResumeSampleMarker } from "./form";
const COLS = ["section", "title", "subtitle", "date", "details"] as const;
type Col = (typeof COLS)[number];
type Row = ResumeRow & { sourceIndex?: number };
type ResumeLayout = "graphic" | "sidebar" | "executive" | "uiux" | "ats";
type ResumeBlockType =
  | "header"
  | "section-heading"
  | "summary-body"
  | "skills-body"
  | "section-body"
  | "entry"
  | "experience-entry"
  | "education-entry";

const RESUME_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;700&family=Fraunces:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;700&family=IBM+Plex+Sans:wght@400;700&family=Inter:wght@400;700&family=Lato:wght@400;700&family=Libre+Baskerville:wght@400;700&family=Lora:wght@400;700&family=Manrope:wght@400;700&family=Merriweather:wght@400;700&family=Montserrat:wght@400;500;600;700;800&family=Nunito+Sans:wght@400;700&family=Open+Sans:wght@400;600;700&family=Outfit:wght@400;700&family=Playfair+Display:wght@400;700&family=Plus+Jakarta+Sans:wght@400;700&family=Poppins:wght@400;700&family=Raleway:wght@400;500;600;700;800&family=Roboto:wght@400;700&family=Roboto+Slab:wght@600;700;800&family=Source+Sans+3:wght@400;700&family=Source+Serif+4:wght@400;700&family=Space+Grotesk:wght@400;700&display=swap";

const ESC: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const CATEGORIZED_SKILLS_CSS = `
.resume ul.r-skills--categorized {
  display: block !important;
  columns: 1 !important;
  column-count: 1 !important;
  list-style: disc !important;
  margin: 0 !important;
  padding: 0 0 0 1.25em !important;
}
.resume ul.r-skills--categorized > li {
  display: list-item !important;
  list-style: disc outside !important;
  margin: 0 0 3px !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  color: inherit !important;
  font: inherit !important;
  line-height: inherit !important;
  overflow-wrap: anywhere !important;
  break-inside: avoid !important;
}
.resume ul.r-skills--categorized > li > strong {
  margin-right: 0.35em !important;
}`;
const esc = (value: string) => value.replace(/[&<>"']/g, (character) => ESC[character]);
const splitWithIndices = (value: string) =>
  value
    .split("|")
    .map((item, index) => ({ value: item.trim(), index }))
    .filter(({ value }) => Boolean(value));

function blockAttributes(
  enabled: boolean,
  id: string,
  type: ResumeBlockType,
  sectionId: string,
  order: number,
): string {
  if (!enabled) return "";
  return ` data-vizify-block-id="${id}" data-vizify-block-type="${type}" data-vizify-section-id="${sectionId}" data-vizify-order="${order}"`;
}

function sectionAttributes(enabled: boolean, sectionId: string, order: number): string {
  return enabled
    ? ` data-vizify-section-id="${sectionId}" data-vizify-section-order="${order}"`
    : "";
}

function editableValue(
  row: Row | undefined,
  field: Col,
  content: string,
  editable: boolean,
  itemIndex?: number,
  valueSuffix = "",
): string {
  if (!editable || row?.sourceIndex === undefined) return content;
  const itemAttribute = itemIndex === undefined ? "" : ` data-vizify-item="${itemIndex}"`;
  const suffixAttribute = valueSuffix ? ` data-vizify-suffix="${esc(valueSuffix)}"` : "";
  return `<span class="vizify-editable" data-vizify-edit="${field}" data-vizify-row="${row.sourceIndex}"${itemAttribute}${suffixAttribute}>${content}</span>`;
}

const KINDS: [string, RegExp][] = [
  ["about", /about|summary|profile|objective/],
  ["experience", /experience|employment|work/],
  ["education", /education|academic/],
  ["awards", /award|certification/],
  ["skills", /skill/],
  ["languages", /language/],
  ["references", /reference/],
];

const TEMPLATES = new Map(
  Array.from(
    RESUME_TEMPLATES_HTML.matchAll(/<template data-template="([^"]+)">([\s\S]*?)<\/template>/g),
    ([, name, content]) => [name, content.trim()] as const,
  ),
);

const RESUME_PREVIEW_SCRIPT = `<script>
var content = document.getElementById("resume-content");
var pageFit = null;
var activeEdit = null;
var pendingEdit = null;
var editCounter = 0;
var blockCommandCounter = 0;
var selectedBlockIds = [];
var lockedBlockIds = [];
var pendingSelectedRows = [];
var pendingBlockCommands = Object.create(null);
var lastResumeHtml = null;
var hoveredBlockId = null;
var lastClickedField = null;
var editStyle = document.createElement("style");
editStyle.textContent = ".vizify-editable{cursor:pointer}.vizify-block-editing{background:#fff}";
document.head.appendChild(editStyle);
var selectionLayer = document.createElement("div");
selectionLayer.setAttribute("aria-hidden", "true");
selectionLayer.style.cssText = "position:fixed;inset:0;z-index:2147483647;pointer-events:none";
document.body.appendChild(selectionLayer);
function getBlockElements(blockId) {
  if (!content || !blockId) return [];
  return Array.from(content.querySelectorAll("[data-vizify-block-id]")).filter(function(element) {
    return element.getAttribute("data-vizify-block-id") === blockId;
  });
}
function getBlockEditTargets(blockId) {
  var containers = Array.from(content.querySelectorAll("[data-vizify-edit-container]"));
  var container = containers.find(function(element) {
    return element.getAttribute("data-vizify-edit-container") === blockId;
  });
  return container ? [container] : getBlockElements(blockId);
}
function editableFieldsInTargets(targets) {
  var fields = [];
  targets.forEach(function(target) {
    var descendants = [target].concat(Array.from(target.querySelectorAll("[data-vizify-edit]")));
    descendants.forEach(function(element) {
      if (element.matches("[data-vizify-edit]") && fields.indexOf(element) === -1) fields.push(element);
    });
  });
  return fields;
}
function blockSignature(blockId) {
  var elements = getBlockElements(blockId);
  if (!elements.length) return "";
  var type = elements[0].getAttribute("data-vizify-block-type") || "";
  var section = elements[0].getAttribute("data-vizify-section-id") || "";
  var text = elements.map(function(element) {
    return (element.innerText || element.textContent || "").replace(/\\s+/g, " ").trim();
  }).join("|");
  return type + "|" + section + "|" + text;
}
function isBlockLocked(blockId) {
  return lockedBlockIds.indexOf(blockId) !== -1;
}
function rowIndicesForBlocks(blockIds, includeLocked) {
  var indices = [];
  blockIds.forEach(function(blockId) {
    if (!includeLocked && isBlockLocked(blockId)) return;
    var elements = getBlockElements(blockId);
    var blockType = elements[0] && elements[0].getAttribute("data-vizify-block-type");
    if (blockType === "section-heading" && elements[0]) {
      var section = elements[0].closest("[data-vizify-section-id]");
      if (section) elements = [section];
    }
    elements.forEach(function(element) {
      var rowElements = [element].concat(Array.from(element.querySelectorAll("[data-vizify-row]")));
      rowElements.forEach(function(rowElement) {
        var rowValue = rowElement.getAttribute("data-vizify-row");
        if (rowValue === null) return;
        var rowIndex = Number(rowValue);
        if (Number.isInteger(rowIndex) && indices.indexOf(rowIndex) === -1) indices.push(rowIndex);
      });
    });
  });
  return indices.sort(function(left, right) { return left - right; });
}
function allBlockIds() {
  return Array.from(content.querySelectorAll("[data-vizify-block-id]")).reduce(function(ids, element) {
    var blockId = element.getAttribute("data-vizify-block-id");
    if (blockId && ids.indexOf(blockId) === -1) ids.push(blockId);
    return ids;
  }, []);
}
function selectBlocksForRows(rowIndices) {
  var blockIds = [];
  rowIndices.forEach(function(rowIndex) {
    var field = content.querySelector('[data-vizify-row="' + rowIndex + '"]');
    var blockId = field && blockIdFromTarget(field);
    if (blockId && blockIds.indexOf(blockId) === -1) blockIds.push(blockId);
  });
  if (!blockIds.length) {
    pendingSelectedRows = rowIndices.slice();
    return;
  }
  pendingSelectedRows = [];
  selectedBlockIds = blockIds;
  drawSelection();
}
function applyPendingSelection() {
  if (pendingSelectedRows.length) selectBlocksForRows(pendingSelectedRows);
}
function requestBlockCommand(action) {
  if (!selectedBlockIds.length && action !== "paste" && action !== "undo" && action !== "redo") return;
  var includeLocked = action === "copy" || action === "paste";
  var rowIndices = rowIndicesForBlocks(selectedBlockIds, includeLocked);
  if ((action === "delete" || action === "duplicate" || action === "copy") && !rowIndices.length) return;
  var requestId = String(Date.now()) + "-" + String(++blockCommandCounter);
  pendingBlockCommands[requestId] = action;
  var message = {
    type: "vizify:resume-block-command",
    requestId: requestId,
    action: action,
    rowIndices: rowIndices
  };
  if (action === "paste") {
    message.afterIndex = rowIndices.length ? rowIndices[rowIndices.length - 1] : null;
  }
  window.parent.postMessage(message, "*");
}
function drawSelection() {
  if (!selectionLayer) return;
  selectionLayer.innerHTML = "";
  var visibleIds = selectedBlockIds.slice();
  if (hoveredBlockId && visibleIds.indexOf(hoveredBlockId) === -1) visibleIds.push(hoveredBlockId);
  lockedBlockIds.forEach(function(blockId) {
    if (visibleIds.indexOf(blockId) === -1) visibleIds.push(blockId);
  });
  visibleIds.forEach(function(blockId) {
    var elements = getBlockElements(blockId);
    if (!elements.length) return;
    var bounds = elements.reduce(function(result, element) {
      var rect = element.getBoundingClientRect();
      return {
        left: Math.min(result.left, rect.left),
        top: Math.min(result.top, rect.top),
        right: Math.max(result.right, rect.right),
        bottom: Math.max(result.bottom, rect.bottom)
      };
    }, { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });
    if (!Number.isFinite(bounds.left) || !Number.isFinite(bounds.top)) return;
    var selected = selectedBlockIds.indexOf(blockId) !== -1;
    if (selected || hoveredBlockId === blockId) {
      var outline = document.createElement("div");
      outline.style.cssText =
        "position:fixed;left:" + bounds.left + "px;top:" + bounds.top + "px;width:" +
        Math.max(0, bounds.right - bounds.left) + "px;height:" +
        Math.max(0, bounds.bottom - bounds.top) + "px;box-sizing:border-box;pointer-events:none;" +
        (selected
          ? "border:2px solid #276ef1"
          : "border:1px solid rgba(39,111,241,.4)");
      outline.setAttribute("data-vizify-selection", blockId);
      selectionLayer.appendChild(outline);
    }
    if (isBlockLocked(blockId)) {
      var lockBadge = document.createElement("span");
      lockBadge.textContent = "🔒";
      lockBadge.setAttribute("aria-label", "Locked");
      lockBadge.style.cssText =
        "position:fixed;left:" + Math.max(0, bounds.right - 20) + "px;top:" +
        Math.max(0, bounds.top - 20) + "px;padding:2px 4px;background:#fff;border:1px solid #d5d5d5;border-radius:4px;font:12px sans-serif";
      selectionLayer.appendChild(lockBadge);
    }
  });
}
function blockIdFromTarget(target) {
  var block = target instanceof Element ? target.closest("[data-vizify-block-id]") : null;
  return block && content && content.contains(block)
    ? block.getAttribute("data-vizify-block-id")
    : null;
}
function editableFieldFromTarget(target) {
  var field = target instanceof Element ? target.closest("[data-vizify-edit]") : null;
  return field && content && content.contains(field) ? field : null;
}
function caretRangeAtPoint(event, target) {
  var range = null;
  if (document.caretRangeFromPoint) {
    range = document.caretRangeFromPoint(event.clientX, event.clientY);
  } else if (document.caretPositionFromPoint) {
    var position = document.caretPositionFromPoint(event.clientX, event.clientY);
    if (position) {
      range = document.createRange();
      range.setStart(position.offsetNode, position.offset);
      range.collapse(true);
    }
  }
  return range && target.contains(range.startContainer) ? range : null;
}
function beginInlineEdit(target, clickEvent) {
  var blockId = blockIdFromTarget(target);
  if (
    !target ||
    pendingEdit ||
    activeEdit ||
    target.hasAttribute("data-vizify-pending") ||
    isBlockLocked(blockId)
  ) return;
  var targets = getBlockEditTargets(blockId);
  var fields = editableFieldsInTargets(targets).map(function(field) {
    var itemValue = field.getAttribute("data-vizify-item");
    return {
      element: field,
      originalText: field.textContent || "",
      field: field.getAttribute("data-vizify-edit"),
      rowIndex: Number(field.getAttribute("data-vizify-row")),
      itemIndex: itemValue === null ? undefined : Number(itemValue),
      suffix: field.getAttribute("data-vizify-suffix") || ""
    };
  });
  if (!targets.length || !fields.length) return;
  activeEdit = {
    blockId: blockId,
    targets: targets,
    originals: targets.map(function(editTarget) {
      return {
        target: editTarget,
        html: editTarget.innerHTML,
        display: editTarget.style.display
      };
    }),
    fields: fields
  };
  var selection = window.getSelection();
  var range = clickEvent ? caretRangeAtPoint(clickEvent, target) : null;
  if (!range && selection && selection.rangeCount) {
    range = selection.getRangeAt(0).cloneRange();
  }
  targets.forEach(function(editTarget) {
    editTarget.contentEditable = "true";
    editTarget.classList.add("vizify-block-editing");
    if (editTarget.hasAttribute("data-vizify-edit-container")) {
      editTarget.style.display = "block";
    }
  });
  var focusTarget = targets.find(function(editTarget) {
    return editTarget.contains(target);
  }) || targets[0];
  focusTarget.focus();
  if (range && target.contains(range.startContainer) && selection) {
    selection.removeAllRanges();
    selection.addRange(range);
  }
}
function restoreInlineEdit(edit) {
  edit.originals.forEach(function(original) {
    original.target.contentEditable = "false";
    original.target.classList.remove("vizify-block-editing");
    original.target.style.display = original.display;
    original.target.innerHTML = original.html;
  });
}
function replacementValuesForFields(edit, replacementText) {
  var normalizedText = replacementText.replace(/\\r\\n?/g, "\\n").trim();
  var lines = normalizedText ? normalizedText.split("\\n") : [""];
  if (edit.fields.length === 1) return [lines.join(" ").trim()];
  if (lines.length > edit.fields.length) {
    lines = lines.slice(0, edit.fields.length - 1).concat(
      lines.slice(edit.fields.length - 1).join(" ")
    );
  }
  while (lines.length < edit.fields.length) lines.push("");
  return lines;
}
function postInlineEditDraft(edit) {
  var updates = edit.fields.map(function(field) {
    var value = (field.element.innerText || field.element.textContent || "")
      .replace(/\\r/g, "")
      .replace(/\\n+/g, " ")
      .trim();
    return {
      rowIndex: field.rowIndex,
      field: field.field,
      value: value + field.suffix,
      itemIndex: field.itemIndex
    };
  }).filter(function(update, index) {
    return update.value !== edit.fields[index].originalText + edit.fields[index].suffix;
  });
  window.parent.postMessage({
    type: "vizify:resume-inline-edit-draft",
    updates: updates
  }, "*");
}
function finishInlineEdit(commit) {
  if (!activeEdit) return;
  var edit = activeEdit;
  activeEdit = null;
  edit.targets.forEach(function(target) {
    target.contentEditable = "false";
    target.classList.remove("vizify-block-editing");
  });
  edit.originals.forEach(function(original) {
    original.target.style.display = original.display;
  });
  if (!commit) {
    window.parent.postMessage({ type: "vizify:resume-inline-edit-draft", updates: [] }, "*");
    restoreInlineEdit(edit);
    drawSelection();
    return;
  }
  var replacedStructure = edit.fields.some(function(field) { return !field.element.isConnected; });
  if (replacedStructure) {
    var replacementText = edit.targets.map(function(target) {
      return target.innerText || target.textContent || "";
    }).join("\\n");
    restoreInlineEdit(edit);
    var replacementValues = replacementValuesForFields(edit, replacementText);
    edit.fields.forEach(function(field, index) {
      field.element.textContent = replacementValues[index] || "";
    });
  }
  var updates = edit.fields.map(function(field) {
    var value = (field.element.innerText || field.element.textContent || "")
      .replace(/\\r/g, "")
      .replace(/\\n+/g, " ")
      .trim();
    return {
      rowIndex: field.rowIndex,
      field: field.field,
      value: value + field.suffix,
      itemIndex: field.itemIndex
    };
  }).filter(function(update, index) {
    return update.value !== edit.fields[index].originalText + edit.fields[index].suffix;
  });
  if (!updates.length) {
    window.parent.postMessage({ type: "vizify:resume-inline-edit-draft", updates: [] }, "*");
    restoreInlineEdit(edit);
    drawSelection();
    return;
  }
  window.parent.postMessage({ type: "vizify:resume-inline-edit-draft", updates: [] }, "*");
  var requestId = String(Date.now()) + "-" + String(++editCounter);
  pendingEdit = { requestId: requestId, originals: edit.originals };
  var message = {
    type: "vizify:resume-inline-edit",
    requestId: requestId,
    updates: updates
  };
  window.parent.postMessage(message, "*");
}
if (content) {
  content.addEventListener("input", function(event) {
    if (!activeEdit || !(event.target instanceof Element)) return;
    if (activeEdit.targets.some(function(target) {
      return target === event.target || target.contains(event.target);
    })) postInlineEditDraft(activeEdit);
  });
  content.addEventListener("click", function(event) {
    if (activeEdit || !(event.target instanceof Element)) return;
    var blockId = blockIdFromTarget(event.target);
    lastClickedField = editableFieldFromTarget(event.target);
    if (!blockId) {
      selectedBlockIds = [];
      hoveredBlockId = null;
      lastClickedField = null;
    } else if (event.shiftKey) {
      var selectedIndex = selectedBlockIds.indexOf(blockId);
      if (selectedIndex === -1) selectedBlockIds.push(blockId);
      else selectedBlockIds.splice(selectedIndex, 1);
    } else {
      selectedBlockIds = [blockId];
    }
    drawSelection();
    if (!event.shiftKey && lastClickedField) beginInlineEdit(lastClickedField, event);
  });
  content.addEventListener("dblclick", function(event) {
    if (!(event.target instanceof Element)) return;
    var field = editableFieldFromTarget(event.target);
    if (field) beginInlineEdit(field);
  });
  content.addEventListener("pointerover", function(event) {
    if (!(event.target instanceof Element)) return;
    hoveredBlockId = blockIdFromTarget(event.target);
    drawSelection();
  });
  content.addEventListener("pointerout", function(event) {
    var fromId = blockIdFromTarget(event.target);
    var toId = blockIdFromTarget(event.relatedTarget);
    if (fromId !== toId) {
      hoveredBlockId = toId;
      drawSelection();
    }
  });
  document.addEventListener("keydown", function(event) {
    if (activeEdit) {
      if (event.key === "Escape") {
        event.preventDefault();
        finishInlineEdit(false);
      } else if (event.key === "Enter") {
        event.preventDefault();
        finishInlineEdit(true);
      }
      return;
    }
    var command = event.ctrlKey || event.metaKey;
    var key = event.key.toLowerCase();
    if (command && key === "a") {
      event.preventDefault();
      selectedBlockIds = allBlockIds();
      drawSelection();
      return;
    }
    if (command && key === "c") {
      event.preventDefault();
      requestBlockCommand("copy");
      return;
    }
    if (command && key === "v") {
      event.preventDefault();
      requestBlockCommand("paste");
      return;
    }
    if (command && key === "d") {
      event.preventDefault();
      requestBlockCommand("duplicate");
      return;
    }
    if (command && key === "l") {
      event.preventDefault();
      selectedBlockIds.forEach(function(blockId) {
        var index = lockedBlockIds.indexOf(blockId);
        if (index === -1) lockedBlockIds.push(blockId);
        else lockedBlockIds.splice(index, 1);
      });
      drawSelection();
      return;
    }
    if (command && key === "z") {
      event.preventDefault();
      requestBlockCommand(event.shiftKey ? "redo" : "undo");
      return;
    }
    if (event.key === "Delete" || event.key === "Backspace") {
      if (selectedBlockIds.length) {
        event.preventDefault();
        requestBlockCommand("delete");
      }
      return;
    }
    if (event.key === "Escape") {
      selectedBlockIds = [];
      drawSelection();
      return;
    }
    if (event.key !== "Enter" || selectedBlockIds.length !== 1) return;
    var field = lastClickedField;
    if (!field || !content.contains(field)) {
      var elements = getBlockElements(selectedBlockIds[0]);
      field = elements
        .map(function(element) {
          return element.matches("[data-vizify-edit]")
            ? element
            : element.querySelector("[data-vizify-edit]");
        })
        .find(Boolean);
    }
    if (field) {
      event.preventDefault();
      beginInlineEdit(field);
    }
  });
  content.addEventListener("focusout", function(event) {
    if (activeEdit && activeEdit.targets.indexOf(event.target) !== -1) finishInlineEdit(true);
  });
}
document.addEventListener("pointerdown", function(event) {
  if (!activeEdit) return;
  var insideEditor = activeEdit.targets.some(function(target) {
    return target === event.target || target.contains(event.target);
  });
  if (!insideEditor) finishInlineEdit(true);
}, true);
window.addEventListener("resize", drawSelection);
window.addEventListener("scroll", drawSelection);
function fitResumeToWidth(settings) {
  if (!content || !settings || !Number.isFinite(settings.pageWidth) || !Number.isFinite(settings.pageHeight)) return;
  var resume = content.querySelector(".resume");
  if (!resume) return;
  document.body.style.padding = "0";
  document.body.style.background = "#fff";
  resume.style.removeProperty("zoom");
  resume.style.setProperty("width", settings.pageWidth + "px", "important");
  resume.style.setProperty("max-width", settings.pageWidth + "px", "important");
  resume.style.setProperty("min-height", settings.pageHeight + "px", "important");
  var contentWidth = Math.max(resume.offsetWidth, resume.scrollWidth);
  var contentHeight = Math.max(resume.offsetHeight, resume.scrollHeight);
  var widthScale = (settings.pageWidth * 0.985) / contentWidth;
  var heightScale = settings.fitToPage === true && contentHeight > 0
    ? (settings.pageHeight * 0.985) / contentHeight
    : 1;
  var scale = Math.min(1, widthScale, heightScale);
  resume.style.zoom = String(scale);
  resume.style.setProperty("width", settings.pageWidth / scale + "px", "important");
  resume.style.setProperty("max-width", settings.pageWidth / scale + "px", "important");
  resume.style.setProperty("min-height", settings.pageHeight / scale + "px", "important");
}
function reportHeight() {
  requestAnimationFrame(function() {
    drawSelection();
    var page = content ? content.querySelector(".resume") : null;
    var pageHeight = page ? Math.ceil(page.getBoundingClientRect().height) : 0;
    var pageScrollHeight = page ? Math.ceil(page.scrollHeight) : 0;
    var bottom = content ? content.getBoundingClientRect().bottom + window.scrollY : 0;
    var paddingTop = parseFloat(window.getComputedStyle(document.body).paddingTop) || 0;
    var paddingBottom = parseFloat(window.getComputedStyle(document.body).paddingBottom) || 0;
    var documentOverflow =
      document.documentElement.scrollHeight > document.documentElement.clientHeight
        ? document.documentElement.scrollHeight
        : 0;
    var bodyOverflow =
      document.body.scrollHeight > document.body.clientHeight ? document.body.scrollHeight : 0;
    var height = Math.ceil(Math.max(
      pageHeight,
      pageScrollHeight,
      bottom - paddingTop,
      content ? content.scrollHeight : 0,
      documentOverflow - paddingTop - paddingBottom,
      bodyOverflow - paddingTop - paddingBottom
    ));
    var atsResume = content ? content.querySelector(".resume--ats") : null;
    var pageCount = 1;
    var longBulletCount = 0;
    if (atsResume) {
      var printableHeight = ((297 - 24) * 96) / 25.4;
      var atsMain = atsResume.querySelector("main");
      var resumeContentHeight = atsMain ? atsMain.offsetTop + atsMain.scrollHeight : 0;
      pageCount = Math.max(1, Math.ceil(resumeContentHeight / printableHeight));
      Array.from(atsResume.querySelectorAll(
        'section[data-ats-section="Experience"] .ats-entry li, section[data-ats-section="Projects"] .ats-entry li'
      )).forEach(function(item) {
        var lineHeight = parseFloat(window.getComputedStyle(item).lineHeight) || 14;
        if (item.getBoundingClientRect().height > lineHeight * 2.1) longBulletCount += 1;
      });
    }
    window.parent.postMessage({
      type: "vizify:resume-preview-height",
      height: height,
      pageCount: pageCount,
      longBulletCount: longBulletCount
    }, "*");
  });
}
if (content && window.ResizeObserver) {
  var resizeObserver = new ResizeObserver(reportHeight);
  resizeObserver.observe(content);
  resizeObserver.observe(document.documentElement);
}
window.addEventListener("message", function(event) {
  if (
    event.source !== window.parent ||
    !event.data ||
    event.data.type !== "vizify:resume-inline-edit-result" ||
    !pendingEdit ||
    event.data.requestId !== pendingEdit.requestId
  ) return;
  var edit = pendingEdit;
  pendingEdit = null;
  if (event.data.ok !== true) restoreInlineEdit(edit);
});
window.addEventListener("message", function(event) {
  if (
    event.source !== window.parent ||
    !event.data ||
    event.data.type !== "vizify:resume-block-command-result" ||
    typeof event.data.requestId !== "string" ||
    !Object.prototype.hasOwnProperty.call(pendingBlockCommands, event.data.requestId)
  ) return;
  var action = pendingBlockCommands[event.data.requestId];
  delete pendingBlockCommands[event.data.requestId];
  if (event.data.ok !== true) return;
  if (action === "delete" || action === "undo" || action === "redo") {
    selectedBlockIds = [];
    if (action !== "delete") lockedBlockIds = [];
    drawSelection();
    return;
  }
  if (
    (action === "duplicate" || action === "paste") &&
    Array.isArray(event.data.insertedRowIndices)
  ) {
    selectBlocksForRows(event.data.insertedRowIndices);
  }
});
window.addEventListener("load", reportHeight);
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(function() {
    if (pageFit) fitResumeToWidth(pageFit);
    reportHeight();
  });
}
window.addEventListener("message", function(event) {
  if (event.source !== window.parent || !event.data || event.data.type !== "vizify:resume-preview" || typeof event.data.html !== "string") return;
  if (!content) return;
  if (event.data.layout !== "ats" && !document.getElementById("resume-fonts")) {
    var fontLink = document.createElement("link");
    fontLink.id = "resume-fonts";
    fontLink.rel = "stylesheet";
    fontLink.href = ${JSON.stringify(RESUME_FONTS_URL)};
    fontLink.onload = function() {
      if (pageFit) fitResumeToWidth(pageFit);
      reportHeight();
    };
    document.head.appendChild(fontLink);
  }
  var lockSnapshots = null;
  if (lastResumeHtml !== event.data.html) {
    lockSnapshots = lockedBlockIds.map(function(blockId) {
      return { blockId: blockId, signature: blockSignature(blockId) };
    });
    lastResumeHtml = event.data.html;
  }
  var styleElement = document.getElementById("resume-styles");
  if (styleElement && typeof event.data.css === "string") {
    styleElement.textContent =
      event.data.css +
      "\\n#resume-content .resume .r-head, #resume-content .resume .r-body, #resume-content .resume .r-sec, #resume-content .resume .r-entry, #resume-content .resume .r-line, #resume-content .resume .r-bullets, #resume-content .resume .r-list, #resume-content .resume .r-contact, #resume-content .resume .r-clist, #resume-content .resume .r-side, #resume-content .resume .r-main { min-width: 0 !important; max-width: 100% !important; }" +
      "\\n#resume-content .resume .r-text, #resume-content .resume .r-bullets li, #resume-content .resume .r-list li, #resume-content .resume .r-contact li, #resume-content .resume .r-clist li { overflow-wrap: anywhere !important; }" +
      "\\n#resume-content .resume .r-contact { flex-wrap: wrap !important; }" +
      "\\n#resume-content .resume .r-contact li { white-space: normal !important; }" +
      "\\n" + ${JSON.stringify(CATEGORIZED_SKILLS_CSS)} +
      "\\n@media (prefers-reduced-motion: no-preference) { .resume, .resume * { transition: color 180ms ease, background-color 180ms ease, border-color 180ms ease, font-size 180ms ease, line-height 180ms ease; } }";
  }
  if (typeof event.data.layout === "string") document.body.dataset.layout = event.data.layout;
  else delete document.body.dataset.layout;
  var template = document.createElement("template");
  template.innerHTML = event.data.html;
  function patch(parent, current, next) {
    if (!current) {
      parent.appendChild(next);
      return;
    }
    if (current.nodeType !== next.nodeType || (current.nodeType === 1 && current.tagName !== next.tagName)) {
      parent.replaceChild(next, current);
      return;
    }
    if (current.nodeType === 3) {
      if (current.nodeValue !== next.nodeValue) current.nodeValue = next.nodeValue;
      return;
    }
    if (current.nodeType !== 1) return;
    Array.from(current.attributes).forEach(function(attribute) {
      if (!next.hasAttribute(attribute.name)) current.removeAttribute(attribute.name);
    });
    Array.from(next.attributes).forEach(function(attribute) {
      if (current.getAttribute(attribute.name) !== attribute.value) current.setAttribute(attribute.name, attribute.value);
    });
    var currentChildren = Array.from(current.childNodes);
    var nextChildren = Array.from(next.childNodes);
    nextChildren.forEach(function(child, index) {
      patch(current, currentChildren[index], child);
    });
    currentChildren.slice(nextChildren.length).forEach(function(child) {
      if (child.parentNode === current) current.removeChild(child);
    });
  }
  var currentChildren = Array.from(content.childNodes);
  var nextChildren = Array.from(template.content.childNodes);
  nextChildren.forEach(function(child, index) {
    patch(content, currentChildren[index], child);
  });
  currentChildren.slice(nextChildren.length).forEach(function(child) {
    if (child.parentNode === content) content.removeChild(child);
  });
  if (lockSnapshots) {
    var restoredLocks = [];
    var currentBlockIds = allBlockIds();
    lockSnapshots.forEach(function(lock) {
      var blockId = lock.blockId;
      if (!getBlockElements(blockId).length || blockSignature(blockId) !== lock.signature) {
        blockId = currentBlockIds.find(function(candidate) {
          return (
            restoredLocks.indexOf(candidate) === -1 &&
            blockSignature(candidate) === lock.signature
          );
        });
      }
      if (blockId && restoredLocks.indexOf(blockId) === -1) restoredLocks.push(blockId);
    });
    lockedBlockIds = restoredLocks;
  }
  applyPendingSelection();
  if (event.data.fitToWidth === true) {
    pageFit = event.data;
    fitResumeToWidth(pageFit);
  }
  reportHeight();
});
window.parent.postMessage({ type: "vizify:resume-preview-ready" }, "*");
</script>`;

function render(name: string, values: Record<string, string> = {}): string {
  const template = TEMPLATES.get(name);
  if (template === undefined) throw new Error(`Missing resume HTML template: ${name}`);

  return template.replace(/<!-- ([A-Z_]+) -->/g, (token, key: string) => {
    if (!(key in values)) throw new Error(`Missing ${key} value in resume template: ${name}`);
    return values[key];
  });
}

const kindOf = (name: string) =>
  KINDS.find(([, expression]) => expression.test(name.toLowerCase()))?.[0] ?? "other";

function icon(kind: "phone" | "mail" | "pin" | "web"): string {
  return render(`icon-${kind}`);
}

function contactKind(value: string): "phone" | "mail" | "pin" | "web" {
  if (value.includes("@")) return "mail";
  if (/^[+\d(][\d\s().+-]{5,}$/.test(value)) return "phone";
  if (/^(https?:\/\/|www\.)/i.test(value)) return "web";
  return "pin";
}

function rich(value: string): string {
  const match = /^([^:]{2,30}):\s+(.*)$/.exec(value);
  return match ? render("rich", { LABEL: esc(match[1]), VALUE: esc(match[2]) }) : esc(value);
}

function languageLevel(value: string): { name: string; score: number | null } {
  const scored = /^(.*?)\s+(\d{1,3})%$/.exec(value);
  if (scored) return { name: scored[1], score: Number(scored[2]) };

  const proficiency = /^(.*?)\s*\(([^()]*)\)$/.exec(value);
  const level = proficiency?.[2].trim().toLowerCase();
  const scores: Record<string, number> = {
    native: 100,
    fluent: 90,
    advanced: 80,
    "upper-intermediate": 75,
    intermediate: 65,
    conversational: 60,
    elementary: 45,
    basic: 40,
    beginner: 25,
  };
  return {
    name: proficiency?.[1].trim() ?? value,
    score: level ? (scores[level] ?? null) : null,
  };
}

function readRows(csv: string): { rows: Row[]; missing: string[] } {
  const table = withResumeHeader(parseCsv(csv));
  if (table.length === 0) return { rows: [], missing: [] };
  const header = table[0].map((value) => value.trim().toLowerCase());
  const columnIndex = (column: Col) => header.indexOf(column);
  if (columnIndex("section") < 0) {
    const rows = readWideResumeRows(table);
    return rows ? { rows, missing: [] } : { rows: [], missing: ["section"] };
  }

  const rows = table.slice(1).map((row, index) => {
    const values = Object.fromEntries(
      COLS.map((column) => [
        column,
        columnIndex(column) < 0 ? "" : (row[columnIndex(column)] ?? "").trim(),
      ]),
    ) as ResumeRow;
    return { ...values, sourceIndex: index + 1 };
  });
  return { rows, missing: [] };
}

function entry(
  row: Row,
  format: (value: string) => string,
  blockAttrs: string,
  editable: boolean,
): string {
  const items = splitWithIndices(row.details);
  return render("entry", {
    BLOCK_ATTRS: blockAttrs,
    TITLE: row.title
      ? render("title", { VALUE: editableValue(row, "title", esc(row.title), editable) })
      : "",
    DATE: row.date
      ? render("date", { VALUE: editableValue(row, "date", esc(row.date), editable) })
      : "",
    SUBTITLE: row.subtitle
      ? render("subtitle", { VALUE: editableValue(row, "subtitle", esc(row.subtitle), editable) })
      : "",
    BULLETS: items.length
      ? render("bullets", {
          ITEMS: items
            .map(({ value, index }) =>
              render("bullet", {
                VALUE: editableValue(row, "details", format(value), editable, index),
              }),
            )
            .join(""),
        })
      : "",
  });
}

function renderSection(
  name: string,
  rows: Row[],
  layout: ResumeLayout | undefined,
  withBlocks: boolean,
  sectionId: string,
  sectionOrder: number,
): string {
  const kind = kindOf(name);
  const items = rows.flatMap((row) =>
    splitWithIndices(row.details).map((item) => ({ ...item, row })),
  );
  let body: string;

  if (rows.some((row) => row.title)) {
    const type: ResumeBlockType =
      kind === "experience"
        ? "experience-entry"
        : kind === "education"
          ? "education-entry"
          : "entry";
    body = rows
      .map((row, index) =>
        entry(
          row,
          kind === "references" ? rich : esc,
          blockAttributes(
            withBlocks,
            `${sectionId}-entry-${row.sourceIndex ?? index}`,
            type,
            sectionId,
            index,
          ),
          withBlocks,
        ),
      )
      .join("");
  } else if (kind === "about") {
    const paragraphs = rows
      .map((row) =>
        render("paragraph", {
          BLOCK_ATTRS: blockAttributes(
            withBlocks,
            `${sectionId}-body`,
            "summary-body",
            sectionId,
            0,
          ),
          VALUE: editableValue(row, "details", esc(row.details), withBlocks),
        }),
      )
      .join("");
    body = withBlocks
      ? `<div data-vizify-edit-container="${sectionId}-body" style="display:contents">${paragraphs}</div>`
      : paragraphs;
  } else if (kind === "skills") {
    const hasSkillCategories = items.some(({ value }) => /^.+:\s*$/.test(value));
    const skillGroups: Array<{
      label?: { value: string; row: Row; index: number };
      skills: typeof items;
    }> = [];
    for (const item of items) {
      if (/^.+:\s*$/.test(item.value)) skillGroups.push({ label: item, skills: [] });
      else if (skillGroups.length) skillGroups[skillGroups.length - 1]!.skills.push(item);
      else skillGroups.push({ skills: [item] });
    }
    const renderedSkills = skillGroups
      .map(({ label, skills }) => {
        const labelHtml = label
          ? `<strong class="r-skill-category">${editableValue(label.row, "details", esc(label.value), withBlocks, label.index)}</strong>`
          : "";
        const skillsHtml = skills
          .map(({ value, row, index }) =>
            editableValue(row, "details", esc(value), withBlocks, index),
          )
          .join(", ");
        return render("skill", { VALUE: `${labelHtml}${skillsHtml}` });
      })
      .join("");
    body = render("skills", {
      BLOCK_ATTRS: blockAttributes(withBlocks, `${sectionId}-body`, "skills-body", sectionId, 0),
      SKILLS_CLASS: hasSkillCategories ? " r-skills--categorized" : "",
      ITEMS: hasSkillCategories
        ? renderedSkills
        : items
            .map(({ value, row, index }) => {
              const match = /^(.*?)\s+(\d{1,3})%$/.exec(value);
              if (layout === "graphic" && match) {
                return render("graphic-skill", {
                  NAME: editableValue(
                    row,
                    "details",
                    esc(match[1]),
                    withBlocks,
                    index,
                    value.slice(match[1].length),
                  ),
                  SCORE: match[2],
                });
              }
              return render("skill", {
                VALUE: editableValue(row, "details", esc(value), withBlocks, index),
              });
            })
            .join(""),
    });
  } else if (kind === "languages" && layout === "graphic") {
    body = render("languages", {
      BLOCK_ATTRS: blockAttributes(withBlocks, `${sectionId}-body`, "section-body", sectionId, 0),
      ITEMS: items
        .map(({ value, row, index }) => {
          const { name, score } = languageLevel(value);
          const suffix = value.slice(name.length);
          const content = render("language", {
            NAME: editableValue(row, "details", esc(name), withBlocks, index, suffix),
            SCORE: String(score ?? 0),
            LABEL: score === null ? "" : `${score}%`,
          });
          return content;
        })
        .join(""),
    });
  } else if (rows.length === 1 && items.length === 1 && kind !== "languages") {
    const { row, value, index } = items[0];
    body = render("paragraph", {
      BLOCK_ATTRS: blockAttributes(
        withBlocks,
        `${sectionId}-body`,
        kind === "about" ? "summary-body" : "section-body",
        sectionId,
        0,
      ),
      VALUE: editableValue(row, "details", esc(value), withBlocks, index),
    });
  } else {
    body = render("list", {
      BLOCK_ATTRS: blockAttributes(withBlocks, `${sectionId}-body`, "section-body", sectionId, 0),
      ITEMS: items
        .map(({ value, row, index }) =>
          render("bullet", {
            VALUE: editableValue(row, "details", rich(value), withBlocks, index),
          }),
        )
        .join(""),
    });
  }

  return render("section", {
    KIND: kind,
    SECTION_ATTRS: sectionAttributes(withBlocks, sectionId, sectionOrder),
    HEADING_ATTRS: blockAttributes(
      withBlocks,
      `${sectionId}-heading`,
      "section-heading",
      sectionId,
      0,
    ),
    NAME: editableValue(rows[0], "section", esc(name), withBlocks),
    BODY: body,
  });
}

const ATS_SECTION_NAMES: Array<[string, RegExp]> = [
  ["Summary", /summary|about|profile|objective/],
  ["Experience", /experience|employment|work/],
  ["Education", /education|academic/],
  ["Skills", /skill|language|framework|tool/],
  ["Projects", /project/],
  ["Certifications", /certification|certificate/],
  ["Awards", /award/],
  ["Publications", /publication|paper/],
];

function atsSectionName(name: string): string | undefined {
  return ATS_SECTION_NAMES.find(([, pattern]) => pattern.test(name.toLowerCase()))?.[0];
}

function atsEntry(row: Row, blockAttrs: string, editable: boolean): string {
  const heading = [
    row.title ? editableValue(row, "title", esc(row.title), editable) : "",
    row.subtitle ? editableValue(row, "subtitle", esc(row.subtitle), editable) : "",
  ]
    .filter(Boolean)
    .join(" — ");
  const time = row.date
    ? `<time>${editableValue(row, "date", esc(row.date), editable)}</time>`
    : "";
  const headingHtml = heading ? `<h3>${heading}${time}</h3>` : time ? `<h3>${time}</h3>` : "";
  const details = splitWithIndices(row.details);
  const detailsHtml = details.length
    ? `<ul>${details
        .map(
          ({ value, index }) =>
            `<li>${editableValue(row, "details", esc(value), editable, index)}</li>`,
        )
        .join("")}</ul>`
    : "";
  return `<article class="ats-entry"${blockAttrs}>${headingHtml}${detailsHtml}</article>`;
}

function atsSection(
  name: string,
  rows: Row[],
  withBlocks: boolean,
  sectionId: string,
  resumeSectionId: string,
  sectionOrder: number,
): string {
  if (name === "Summary") {
    const paragraphs = rows
      .map((row) => {
        const field = row.details ? "details" : row.title ? "title" : "subtitle";
        const value = row.details || row.title || row.subtitle;
        return value
          ? `<p${blockAttributes(withBlocks, `${sectionId}-body`, "summary-body", sectionId, 0)}>${editableValue(row, field, esc(value), withBlocks)}</p>`
          : "";
      })
      .join("");
    if (!paragraphs) return "";
    const body = withBlocks
      ? `<div data-vizify-edit-container="${sectionId}-body" style="display:contents">${paragraphs}</div>`
      : paragraphs;
    return `<section class="r-sec" data-s="${resumeSectionId}" data-ats-section="Summary"${sectionAttributes(
      withBlocks,
      sectionId,
      sectionOrder,
    )}><h2${blockAttributes(withBlocks, `${sectionId}-heading`, "section-heading", sectionId, 0)}>${editableValue(rows[0], "section", "Summary", withBlocks)}</h2>${body}</section>`;
  }
  const type: ResumeBlockType =
    name === "Experience"
      ? "experience-entry"
      : name === "Education"
        ? "education-entry"
        : name === "Skills"
          ? "skills-body"
          : "entry";
  const groupedSkillId = `${sectionId}-body`;
  const content = rows
    .map((row, index) =>
      atsEntry(
        row,
        blockAttributes(
          withBlocks,
          type === "skills-body"
            ? groupedSkillId
            : `${sectionId}-entry-${row.sourceIndex ?? index}`,
          type,
          sectionId,
          type === "skills-body" ? 0 : index,
        ),
        withBlocks,
      ),
    )
    .join("");
  return content
    ? `<section class="r-sec" data-s="${resumeSectionId}" data-ats-section="${esc(name)}"${sectionAttributes(
        withBlocks,
        sectionId,
        sectionOrder,
      )}><h2${blockAttributes(withBlocks, `${sectionId}-heading`, "section-heading", sectionId, 0)}>${editableValue(rows[0], "section", esc(name), withBlocks)}</h2>${content}</section>`
    : "";
}

function renderAtsResume(
  rows: Row[],
  withBlocks = false,
  hiddenSections: readonly string[] = [],
): string {
  let name = "";
  let nameRow: Row | undefined;
  let role = "";
  let roleRow: Row | undefined;
  const contacts: Array<{ value: string; row: Row; index: number }> = [];
  const sections = new Map<string, Row[]>();

  for (const row of rows) {
    const key = row.section.trim().toLowerCase();
    if (key === "name") {
      if (row.title) {
        name = row.title;
        nameRow = row;
      } else if (!nameRow) nameRow = row;
      if (row.subtitle) {
        role = row.subtitle;
        roleRow = row;
      } else if (!roleRow) roleRow = row;
      continue;
    }
    if (key === "contact" || key === "email" || key === "phone") {
      contacts.push(
        ...splitWithIndices(row.details).map(({ value, index }) => ({ value, row, index })),
      );
      continue;
    }
    if (key === "photo") continue;
    const section = atsSectionName(row.section);
    if (section) sections.set(section, [...(sections.get(section) ?? []), row]);
  }

  const header = `<header${blockAttributes(withBlocks, "header", "header", "header", 0)}><h1>${editableValue(nameRow, "title", esc(name || (nameRow ? "YOUR NAME" : "")), withBlocks)}</h1>${role || roleRow ? `<p>${editableValue(roleRow, "subtitle", esc(role || "ROLE TITLE"), withBlocks)}</p>` : ""}<p class="ats-contact">${contacts
    .map(({ value, row, index }) => editableValue(row, "details", esc(value), withBlocks, index))
    .join(" · ")}</p></header>`;
  const body = [...sections]
    .map(([section, sectionRows], index) => ({ section, sectionRows, index }))
    .filter(({ section }) => !hiddenSections.includes(kindOf(section)))
    .map(({ section, sectionRows, index }) =>
      atsSection(section, sectionRows, withBlocks, `section-${index}`, kindOf(section), index),
    )
    .join("");
  return `<article class="resume resume--ats">${header}<main class="r-body">${body}</main></article>`;
}

function emptyResume(layout?: ResumeLayout, withBlocks = false): string {
  if (layout === "ats") return renderAtsResume([], withBlocks);
  const header = render("header", {
    BLOCK_ATTRS: blockAttributes(withBlocks, "header", "header", "header", 0),
    PHOTO: "",
    IDENTITY: "",
    CONTACTS: "",
    DECORATIONS: layout === "uiux" ? render("uiux-stickers") : "",
  });

  if (layout === "uiux") {
    return render("article-uiux", {
      HEADER: header,
      CONTACT_SECTION: "",
      BODY: "",
      SOCIALS: render("uiux-socials"),
    });
  }
  if (layout === "executive") {
    return render("article-executive", { HEADER: header, BODY: "" });
  }
  if (layout === "graphic") {
    return render("article-graphic", {
      HEADER: header,
      ABOUT: "",
      SIDEBAR: "",
      CONTACT_SECTION: "",
      MAIN: "",
    });
  }
  if (layout === "sidebar") {
    return render("article-sidebar", {
      HEADER: header,
      CONTACT_SECTION: "",
      SIDEBAR: "",
      MAIN: "",
    });
  }

  return render("article-default", {
    HEADER: header,
    CONTACT_SECTION: "",
    BODY: "",
  });
}

/** Converts resume CSV into HTML. All user-provided text and image sources are escaped. */
export function resumeToHtml(
  csv: string,
  photoOverride = "",
  layout?: ResumeLayout,
  fallbackPhoto = "",
  withBlocks = false,
  hiddenSections: readonly string[] = [],
): string {
  const { rows, missing } = readRows(csv);
  if (missing.length) {
    return render("error", {
      MESSAGE: `Resume view needs columns: ${COLS.join(", ")}. Missing: ${missing.join(", ")}. Use the Template button for the right format.`,
    });
  }
  if (rows.length === 0) return emptyResume(layout, withBlocks);
  if (layout === "ats") return renderAtsResume(rows, withBlocks, hiddenSections);

  let name = "";
  let nameRow: Row | undefined;
  let role = "";
  let roleRow: Row | undefined;
  let photo = "";
  let contactName = "Contact";
  const contacts: Array<{
    value: string;
    kind: "phone" | "mail" | "pin" | "web";
    row: Row;
    index: number;
  }> = [];
  const sections = new Map<string, Row[]>();

  for (const row of rows) {
    if (!row.section) continue;
    const key = row.section.toLowerCase();
    if (key === "name") {
      if (row.title) {
        name = row.title;
        nameRow = row;
      } else if (!nameRow) nameRow = row;
      if (row.subtitle) {
        role = row.subtitle;
        roleRow = row;
      } else if (!roleRow) roleRow = row;
    } else if (key === "photo") {
      photo = safePhotoSrc(row.details) || photo;
    } else if (key === "contact" || key === "email") {
      contactName = key === "email" ? "Contact" : row.section;
      contacts.push(
        ...splitWithIndices(row.details).map(({ value, index }) => ({
          value,
          kind: key === "email" ? "mail" : contactKind(value),
          row,
          index,
        })),
      );
    } else {
      sections.set(row.section, [...(sections.get(row.section) ?? []), row]);
    }
  }

  const shownPhoto = safePhotoSrc(photoOverride) || photo || safePhotoSrc(fallbackPhoto);
  const contactItems = contacts
    .map(({ value, kind, row, index }) =>
      render("contact-item", {
        ICON: icon(kind),
        VALUE: editableValue(row, "details", esc(value), withBlocks, index),
      }),
    )
    .join("");
  const contactsInSection = layout === "uiux" || layout === "graphic" || layout === "sidebar";
  const displayName =
    layout === "graphic" && name.includes(" ")
      ? (() => {
          const parts = name.trim().match(/^(.+?)\s+(\S+)$/);
          return parts
            ? render("name-graphic", { FIRST: esc(parts[1]), LAST: esc(parts[2]) })
            : render("name", { VALUE: esc(name) });
        })()
      : render("name", { VALUE: esc(name || (nameRow ? "YOUR NAME" : "")) });
  const headerBlockAttrs = blockAttributes(withBlocks, "header", "header", "header", 0);
  const head = render("header", {
    BLOCK_ATTRS: headerBlockAttrs,
    PHOTO: shownPhoto ? render("photo", { SRC: esc(shownPhoto) }) : "",
    IDENTITY: render("identity", {
      NAME: nameRow ? editableValue(nameRow, "title", displayName, withBlocks) : "",
      ROLE:
        role || roleRow
          ? render("role", {
              VALUE: editableValue(roleRow, "subtitle", esc(role || "ROLE TITLE"), withBlocks),
            })
          : "",
    }),
    CONTACTS:
      contactItems && !contactsInSection
        ? render("contact-list", { BLOCK_ATTRS: "", ITEMS: contactItems })
        : "",
    DECORATIONS: layout === "uiux" ? render("uiux-stickers") : "",
  });
  const contactSection =
    contactItems && contactsInSection
      ? render("contact-section", {
          BLOCK_ATTRS: headerBlockAttrs,
          NAME: editableValue(contacts[0]?.row, "section", esc(contactName), withBlocks),
          ITEMS: contactItems,
        })
      : "";
  const renderedSections = [...sections]
    .map(([sectionName, sectionRows], index) => {
      const sectionId = `section-${index}`;
      return {
        kind: kindOf(sectionName),
        html: renderSection(sectionName, sectionRows, layout, withBlocks, sectionId, index),
      };
    })
    .filter(({ kind }) => !hiddenSections.includes(kind));

  if (layout === "uiux") {
    return render("article-uiux", {
      HEADER: head,
      CONTACT_SECTION: contactSection,
      BODY: renderedSections.map(({ html }) => html).join(""),
      SOCIALS: render("uiux-socials"),
    });
  }

  if (layout === "executive") {
    return render("article-executive", {
      HEADER: head,
      BODY: renderedSections.map(({ html }) => html).join(""),
    });
  }

  if (layout === "graphic") {
    return render("article-graphic", {
      HEADER: head,
      ABOUT: renderedSections
        .filter(({ kind }) => kind === "about")
        .map(({ html }) => html)
        .join(""),
      SIDEBAR: renderedSections
        .filter(({ kind }) => ["education", "skills", "languages"].includes(kind))
        .map(({ html }) => html)
        .join(""),
      CONTACT_SECTION: contactSection,
      MAIN: renderedSections
        .filter(({ kind }) => !["about", "education", "skills", "languages"].includes(kind))
        .map(({ html }) => html)
        .join(""),
    });
  }

  if (layout === "sidebar") {
    return render("article-sidebar", {
      HEADER: head,
      CONTACT_SECTION: contactSection,
      SIDEBAR: renderedSections
        .filter(({ kind }) => ["education", "skills", "languages"].includes(kind))
        .map(({ html }) => html)
        .join(""),
      MAIN: renderedSections
        .filter(({ kind }) => !["education", "skills", "languages"].includes(kind))
        .map(({ html }) => html)
        .join(""),
    });
  }

  return render("article-default", {
    HEADER: head,
    CONTACT_SECTION: contactSection,
    BODY: renderedSections.map(({ html }) => html).join(""),
  });
}

/** Creates the standalone resume document used by preview, download, and PDF export. */
export function buildResumeDocument(
  csv: string,
  css: string,
  photo = "",
  layout?: ResumeLayout,
  fallbackPhoto = "",
): string {
  const safeCss = css.replace(/<\/style/gi, "<\\/style");
  const sampleNotice = hasResumeSampleMarker(csv)
    ? '<div role="status" style="margin:12px auto;max-width:680px;padding:8px 12px;border:1px solid #d97706;border-radius:8px;background:#fffbeb;color:#78350f;font:600 12px Arial,sans-serif;text-align:center">Sample data — replace or clear this content before exporting or applying.</div>'
    : "";
  return render("document", {
    RESUME_CSS: `${safeCss}\n${CATEGORIZED_SKILLS_CSS}`,
    FONT_STYLESHEET: layout === "ats" ? "" : `<link rel="stylesheet" href="${RESUME_FONTS_URL}">`,
    LAYOUT: layout ?? "",
    RESUME: `${sampleNotice}${resumeToHtml(csv, photo, layout, fallbackPhoto)}`,
    PREVIEW_SCRIPT: "",
  });
}

const RESUME_THUMBNAIL_HEIGHT_SCRIPT = `<script>
(function () {
  function reportHeight() {
    var page = document.querySelector("#resume-content .resume");
    var height = Math.ceil(Math.max(
      document.documentElement.scrollHeight,
      document.body.scrollHeight,
      page ? page.offsetTop + page.scrollHeight : 0
    ));
    window.parent.postMessage({
      type: "vizify:resume-thumbnail-height",
      height: height
    }, "*");
  }
  if (window.ResizeObserver) {
    var observer = new ResizeObserver(reportHeight);
    observer.observe(document.documentElement);
    var page = document.querySelector("#resume-content .resume");
    if (page) observer.observe(page);
  }
  window.addEventListener("load", reportHeight);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(reportHeight);
  reportHeight();
})();
</script>`;

/** Adds height reporting to the rendered resume for full-page, scaled gallery previews. */
export function buildResumeThumbnailDocument(
  csv: string,
  css: string,
  layout?: ResumeLayout,
): string {
  return buildResumeDocument(csv, css, "", layout)
    .replace(/\r\n?/g, "\n")
    .replace("</body>", `${RESUME_THUMBNAIL_HEIGHT_SCRIPT}</body>`);
}

export function buildResumePreviewDocument(css: string, layout?: ResumeLayout): string {
  const safeCss = css.replace(/<\/style/gi, "<\\/style");
  return render("document", {
    RESUME_CSS: safeCss,
    FONT_STYLESHEET: "",
    LAYOUT: layout ?? "",
    RESUME: "",
    PREVIEW_SCRIPT: RESUME_PREVIEW_SCRIPT,
  });
}
