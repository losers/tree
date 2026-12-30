<template>
  <div class="rte-wrap">
    <div class="rte-toolbar" role="toolbar" aria-label="Text formatting">
      <button
        type="button"
        class="rte-btn"
        :class="{ active: active.bold }"
        @mousedown.prevent="exec('bold')"
        title="Bold (Ctrl+B)"
        aria-label="Bold"
      >
        <i class="icofont-bold"></i>
      </button>
      <button
        type="button"
        class="rte-btn"
        :class="{ active: active.italic }"
        @mousedown.prevent="exec('italic')"
        title="Italic (Ctrl+I)"
        aria-label="Italic"
      >
        <i class="icofont-italic"></i>
      </button>
      <button
        type="button"
        class="rte-btn"
        :class="{ active: active.underline }"
        @mousedown.prevent="exec('underline')"
        title="Underline (Ctrl+U)"
        aria-label="Underline"
      >
        <i class="icofont-underline"></i>
      </button>

      <span class="rte-sep"></span>

      <button
        type="button"
        class="rte-btn"
        :class="{ active: active.block === 'h2' }"
        @mousedown.prevent="toggleBlock('H2')"
        title="Section heading"
        aria-label="Heading"
      >
        <i class="icofont-heading"></i>
      </button>
      <button
        type="button"
        class="rte-btn"
        :class="{ active: active.block === 'blockquote' }"
        @mousedown.prevent="toggleBlock('BLOCKQUOTE')"
        title="Quote"
        aria-label="Quote"
      >
        <i class="icofont-quote-left"></i>
      </button>

      <span class="rte-sep"></span>

      <button
        type="button"
        class="rte-btn"
        :class="{ active: active.ul }"
        @mousedown.prevent="exec('insertUnorderedList')"
        title="Bullet list"
        aria-label="Bullet list"
      >
        <i class="icofont-listing-box"></i>
      </button>
      <button
        type="button"
        class="rte-btn"
        :class="{ active: active.ol }"
        @mousedown.prevent="exec('insertOrderedList')"
        title="Numbered list"
        aria-label="Numbered list"
      >
        <i class="icofont-listing-number"></i>
      </button>

      <span class="rte-sep"></span>

      <button
        type="button"
        class="rte-btn"
        @mousedown.prevent="toggleLinkInput"
        title="Add link"
        aria-label="Add link"
      >
        <i class="icofont-link"></i>
      </button>
      <button
        type="button"
        class="rte-btn"
        @mousedown.prevent="exec('removeFormat')"
        title="Clear formatting"
        aria-label="Clear formatting"
      >
        <i class="icofont-close-line"></i>
      </button>
    </div>

    <div v-if="showLinkBar" class="rte-link-bar">
      <input
        ref="linkInput"
        v-model="linkUrl"
        type="url"
        class="rte-link-input"
        placeholder="https://example.com"
        @keydown.enter.prevent="applyLink"
        @keydown.esc.prevent="closeLinkBar"
      />
      <button type="button" class="rte-link-apply" @click="applyLink">Add</button>
      <button type="button" class="rte-link-cancel" @click="closeLinkBar">Cancel</button>
    </div>

    <div
      ref="editor"
      class="rte-content"
      contenteditable="true"
      :data-placeholder="placeholder"
      spellcheck="true"
      @input="onInput"
      @paste="onPaste"
      @keyup="updateActiveState"
      @mouseup="updateActiveState"
    ></div>
  </div>
</template>

<script>
import { sanitizeStoryHtml } from "@/util/stories";

export default {
  name: "RichTextEditor",
  props: {
    value: {
      type: String,
      default: "",
    },
    placeholder: {
      type: String,
      default: "Start writing your family story...",
    },
  },
  data() {
    return {
      lastEmitted: null,
      emitTimer: null,
      showLinkBar: false,
      linkUrl: "",
      savedRange: null,
      active: {
        bold: false,
        italic: false,
        underline: false,
        ul: false,
        ol: false,
        block: "",
      },
    };
  },
  watch: {
    value(newVal) {
      // Only update DOM when changed externally so typing never jumps the cursor
      const next = newVal || "";
      if (next === this.lastEmitted) return;
      if (this.$refs.editor && this.$refs.editor.innerHTML !== next) {
        this.$refs.editor.innerHTML = sanitizeStoryHtml(next);
        this.lastEmitted = this.$refs.editor.innerHTML;
      }
    },
  },
  mounted() {
    if (this.$refs.editor) {
      const initial = sanitizeStoryHtml(this.value || "");
      this.$refs.editor.innerHTML = initial;
      this.lastEmitted = initial;
    }
    try {
      document.execCommand("defaultParagraphSeparator", false, "p");
    } catch (e) {
      // ignore unsupported command
    }
    document.addEventListener("selectionchange", this.handleSelectionChange);
  },
  beforeDestroy() {
    document.removeEventListener("selectionchange", this.handleSelectionChange);
    if (this.emitTimer) {
      clearTimeout(this.emitTimer);
      this.emitNow();
    }
  },
  methods: {
    getHtml() {
      return this.$refs.editor ? this.$refs.editor.innerHTML : "";
    },
    flush() {
      if (this.emitTimer) {
        clearTimeout(this.emitTimer);
        this.emitTimer = null;
      }
      const html = this.getHtml();
      this.lastEmitted = html;
      this.$emit("input", html);
      return html;
    },
    focus() {
      if (this.$refs.editor) {
        this.$refs.editor.focus();
      }
    },
    onInput() {
      // Debounce parent updates so keystrokes stay instantaneous and lag-free
      if (this.emitTimer) clearTimeout(this.emitTimer);
      this.emitTimer = setTimeout(() => {
        this.emitNow();
      }, 220);
    },
    emitNow() {
      this.emitTimer = null;
      const html = this.getHtml();
      this.lastEmitted = html;
      this.$emit("input", html);
    },
    onPaste(e) {
      const clipboard = e.clipboardData || window.clipboardData;
      if (!clipboard) return;
      const html = clipboard.getData("text/html");
      const text = clipboard.getData("text/plain");
      if (html) {
        e.preventDefault();
        const cleaned = sanitizeStoryHtml(html);
        document.execCommand("insertHTML", false, cleaned);
        this.onInput();
      } else if (text) {
        // Plain text paste preserves clean theme colors automatically
        e.preventDefault();
        document.execCommand("insertText", false, text);
        this.onInput();
      }
    },
    exec(cmd, val = null) {
      this.focus();
      document.execCommand(cmd, false, val);
      this.updateActiveState();
      this.onInput();
    },
    toggleBlock(tag) {
      this.focus();
      const current = (document.queryCommandValue("formatBlock") || "").toUpperCase();
      const next = current === tag ? "P" : tag;
      document.execCommand("formatBlock", false, next);
      this.updateActiveState();
      this.onInput();
    },
    toggleLinkInput() {
      if (this.showLinkBar) {
        this.closeLinkBar();
        return;
      }
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && this.$refs.editor && this.$refs.editor.contains(sel.anchorNode)) {
        this.savedRange = sel.getRangeAt(0).cloneRange();
      } else {
        this.savedRange = null;
      }
      this.linkUrl = "";
      this.showLinkBar = true;
      this.$nextTick(() => {
        if (this.$refs.linkInput) this.$refs.linkInput.focus();
      });
    },
    applyLink() {
      let url = (this.linkUrl || "").trim();
      if (!url) {
        this.closeLinkBar();
        return;
      }
      if (!/^https?:\/\//i.test(url) && !/^mailto:/i.test(url)) {
        url = "https://" + url;
      }
      this.focus();
      if (this.savedRange) {
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(this.savedRange);
      }
      const sel = window.getSelection();
      if (sel && sel.toString().trim().length === 0) {
        const safe = url.replace(/"/g, "&quot;").replace(/</g, "&lt;");
        document.execCommand("insertHTML", false, `<a href="${safe}" target="_blank" rel="noopener noreferrer">${safe}</a>`);
      } else {
        document.execCommand("createLink", false, url);
      }
      this.closeLinkBar();
      this.onInput();
    },
    closeLinkBar() {
      this.showLinkBar = false;
      this.linkUrl = "";
      this.savedRange = null;
    },
    handleSelectionChange() {
      const sel = window.getSelection();
      if (!sel || !this.$refs.editor) return;
      if (this.$refs.editor.contains(sel.anchorNode)) {
        this.updateActiveState();
      }
    },
    updateActiveState() {
      try {
        this.active.bold = document.queryCommandState("bold");
        this.active.italic = document.queryCommandState("italic");
        this.active.underline = document.queryCommandState("underline");
        this.active.ul = document.queryCommandState("insertUnorderedList");
        this.active.ol = document.queryCommandState("insertOrderedList");
        this.active.block = (document.queryCommandValue("formatBlock") || "").toLowerCase();
      } catch (e) {
        // ignore selection query errors
      }
    },
  },
};
</script>

<style scoped>
.rte-wrap {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface);
  overflow: hidden;
}

.rte-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  padding: 8px 10px;
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 4;
}

.rte-btn {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  font-size: 15px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease;
}
.rte-btn:hover {
  background: var(--surface);
  color: var(--text);
  border-color: var(--border);
}
.rte-btn.active {
  background: var(--primary-soft);
  color: var(--primary);
  border-color: var(--primary-border);
}

.rte-sep {
  width: 1px;
  height: 20px;
  background: var(--border-strong);
  margin: 0 4px;
}

.rte-link-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
}

.rte-link-input {
  flex: 1 1 auto;
  min-width: 0;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text);
  font-size: 13.5px;
  outline: none;
}
.rte-link-input:focus {
  border-color: var(--primary);
}

.rte-link-apply,
.rte-link-cancel {
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.rte-link-apply {
  border: 1px solid var(--primary);
  background: var(--primary);
  color: #ffffff;
}
.rte-link-cancel {
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text-muted);
}

.rte-content {
  min-height: 300px;
  padding: 20px 22px;
  font-size: 16.5px;
  line-height: 1.75;
  color: var(--text);
  outline: none;
  word-wrap: break-word;
  overflow-wrap: break-word;
}

.rte-content:empty::before {
  content: attr(data-placeholder);
  color: var(--text-subtle);
  pointer-events: none;
}

.rte-content ::v-deep p {
  margin: 0 0 12px;
}
.rte-content ::v-deep h2,
.rte-content ::v-deep h3 {
  margin: 18px 0 8px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--text);
}
.rte-content ::v-deep h2 {
  font-size: 21px;
}
.rte-content ::v-deep h3 {
  font-size: 18px;
}
.rte-content ::v-deep blockquote {
  margin: 14px 0;
  padding: 8px 16px;
  border-left: 3px solid var(--primary);
  background: var(--surface-2);
  border-radius: 0 8px 8px 0;
  color: var(--text-muted);
  font-style: italic;
}
.rte-content ::v-deep ul,
.rte-content ::v-deep ol {
  margin: 8px 0 14px;
  padding-left: 24px;
}
.rte-content ::v-deep li {
  margin-bottom: 4px;
}
.rte-content ::v-deep a {
  color: var(--primary);
  text-decoration: underline;
}

@media (max-width: 640px) {
  .rte-content {
    padding: 16px;
    font-size: 15.5px;
    min-height: 240px;
  }
}
</style>
