<template>
  <span class="share-btn-wrap" :class="{ 'is-circle-wrap': variant === 'circle' }">
    <button
      v-if="variant === 'circle'"
      type="button"
      class="circle-share-btn"
      @click="openModal"
      :title="buttonTitle"
    >
      <div class="circle-icon-box">
        <i class="icofont-share"></i>
      </div>
      <span class="circle-label">{{ buttonText }}</span>
    </button>
    <button
      v-else
      type="button"
      class="share-trigger-btn"
      :class="{ 'is-icon-only': iconOnly, 'is-compact': compact }"
      @click="openModal"
      :title="buttonTitle"
    >
      <i class="icofont-share"></i>
      <span v-if="!iconOnly">{{ buttonText }}</span>
    </button>

    <div v-if="isOpen" class="share-modal-overlay" @click.self="closeModal">
      <div class="share-modal-card">
        <div class="share-modal-header">
          <div>
            <h4 class="share-modal-title">Share view-only link</h4>
            <p class="share-modal-sub">{{ shareLabel }} — opens directly without a PIN</p>
          </div>
          <button type="button" class="share-close-btn" @click="closeModal" aria-label="Close">
            <i class="icofont-close-line"></i>
          </button>
        </div>

        <div class="share-modal-body">
          <div class="share-field">
            <label class="share-field-label">Link expires</label>
            <div class="expiry-row">
              <button
                v-for="opt in expiryOptions"
                :key="String(opt.value)"
                type="button"
                class="expiry-btn"
                :class="{ active: expiresInDays === opt.value }"
                @click="changeExpiry(opt.value)"
              >
                {{ opt.label }}
              </button>
            </div>
          </div>

          <div v-if="creating" class="share-status">
            <span class="spinner-border spinner-border-sm"></span>
            <span>Creating link...</span>
          </div>

          <div v-else-if="errorMsg" class="share-error">
            {{ errorMsg }}
          </div>

          <div v-else-if="generatedUrl" class="share-link-box">
            <input
              type="text"
              class="share-url-input"
              :value="generatedUrl"
              readonly
              @click="$event.target.select()"
            />
            <button type="button" class="share-copy-btn" @click="handleCopy">
              <i :class="copied ? 'icofont-check' : 'icofont-ui-copy'"></i>
              <span>{{ copied ? 'Copied' : 'Copy' }}</span>
            </button>
          </div>
        </div>

        <div class="share-modal-footer" v-if="generatedUrl && !creating">
          <button type="button" class="share-footer-btn" @click="handleWhatsApp">
            <i class="icofont-brand-whatsapp"></i> WhatsApp
          </button>
          <button
            v-if="canNativeShare"
            type="button"
            class="share-footer-btn primary"
            @click="handleNativeShare"
          >
            <i class="icofont-share"></i> Share
          </button>
        </div>
      </div>
    </div>
  </span>
</template>

<script>
import { createShareLink, copyText } from "@/util/share";

export default {
  name: "ShareButton",
  props: {
    type: { type: String, required: true },
    params: { type: Object, default: () => ({}) },
    label: { type: String, default: "" },
    message: { type: String, default: "" },
    buttonText: { type: String, default: "Share" },
    buttonTitle: { type: String, default: "Share view-only link" },
    iconOnly: { type: Boolean, default: false },
    compact: { type: Boolean, default: false },
    variant: { type: String, default: "button" },
  },
  data() {
    return {
      isOpen: false,
      creating: false,
      errorMsg: "",
      generatedUrl: "",
      copied: false,
      expiresInDays: null,
      expiryOptions: [
        { label: "Never", value: null },
        { label: "7 days", value: 7 },
        { label: "30 days", value: 30 },
      ],
    };
  },
  computed: {
    surname() {
      return this.$route.params.id;
    },
    shareLabel() {
      return this.label || "Shared view";
    },
    canNativeShare() {
      return typeof navigator !== "undefined" && typeof navigator.share === "function";
    },
  },
  methods: {
    async openModal() {
      this.isOpen = true;
      this.copied = false;
      this.errorMsg = "";
      await this.generate();
    },
    closeModal() {
      this.isOpen = false;
    },
    async changeExpiry(val) {
      if (this.expiresInDays === val) return;
      this.expiresInDays = val;
      await this.generate();
    },
    async generate() {
      if (!this.surname) {
        this.errorMsg = "Open a family tree first to create a share link.";
        return;
      }
      this.creating = true;
      this.errorMsg = "";
      this.copied = false;
      try {
        const link = await createShareLink(this.surname, {
          type: this.type,
          params: this.params,
          label: this.label,
          expiresInDays: this.expiresInDays,
        });
        this.generatedUrl = link.url;
      } catch (err) {
        const msg = err.response && err.response.data && err.response.data.message;
        if (err.response && err.response.status === 403) {
          this.errorMsg = "Please unlock this family with a PIN or share link first.";
        } else {
          this.errorMsg = msg || "Could not create share link. Please try again.";
        }
      } finally {
        this.creating = false;
      }
    },
    async handleCopy() {
      if (!this.generatedUrl) return;
      await copyText(this.generatedUrl);
      this.copied = true;
      setTimeout(() => (this.copied = false), 2000);
    },
    handleWhatsApp() {
      const text = encodeURIComponent(`${this.message || this.shareLabel}\n${this.generatedUrl}`);
      window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
    },
    async handleNativeShare() {
      try {
        await navigator.share({
          title: this.shareLabel,
          text: this.message || this.shareLabel,
          url: this.generatedUrl,
        });
      } catch (e) {
        // user canceled
      }
    },
  },
};
</script>

<style scoped>
.share-btn-wrap {
  display: inline-flex;
}

.circle-share-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
}

.circle-icon-box {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  background: var(--primary-soft);
  border: 1px solid var(--primary-border);
  color: var(--primary);
  transition: background-color 0.15s ease, color 0.15s ease;
}

.circle-share-btn:hover .circle-icon-box {
  background: var(--primary);
  color: #ffffff;
}

.circle-label {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--text-subtle);
}

.share-trigger-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.share-trigger-btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.share-trigger-btn.is-compact {
  padding: 5px 10px;
  font-size: 12px;
}

.share-trigger-btn.is-icon-only {
  width: 44px;
  height: 44px;
  padding: 0;
  font-size: 18px;
  border-radius: 10px;
}

.share-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 2000;
}

.share-modal-card {
  width: 100%;
  max-width: 440px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  color: var(--text);
  text-align: left;
  overflow: hidden;
}

.share-modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px;
  border-bottom: 1px solid var(--border);
}

.share-modal-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text);
  margin: 0 0 2px;
}

.share-modal-sub {
  font-size: 12.5px;
  color: var(--text-subtle);
  margin: 0;
}

.share-close-btn {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  cursor: pointer;
  flex-shrink: 0;
}

.share-close-btn:hover {
  background: var(--surface-2);
  color: var(--text);
}

.share-modal-body {
  padding: 16px 18px;
}

.share-field {
  margin-bottom: 14px;
}

.share-field-label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.expiry-row {
  display: flex;
  gap: 6px;
}

.expiry-btn {
  flex: 1;
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text-muted);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
}

.expiry-btn.active {
  background: var(--primary-soft);
  border-color: var(--primary);
  color: var(--primary);
  font-weight: 600;
}

.share-status {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-muted);
  padding: 10px 0;
}

.share-error {
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--danger-soft);
  border: 1px solid var(--danger-border);
  color: var(--danger);
  font-size: 13px;
}

.share-link-box {
  display: flex;
  gap: 8px;
}

.share-url-input {
  flex: 1;
  min-width: 0;
  background: var(--bg);
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  color: var(--text);
  font-size: 12.5px;
  font-family: monospace;
  padding: 8px 10px;
  outline: none;
}

.share-copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid var(--primary);
  background: var(--primary);
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.share-copy-btn:hover {
  background: var(--primary-hover);
}

.share-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 18px;
  border-top: 1px solid var(--border);
}

.share-footer-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 8px;
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.share-footer-btn.primary {
  background: var(--primary);
  border-color: var(--primary);
  color: #ffffff;
}
</style>
