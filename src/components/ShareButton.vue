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
          <div v-if="loading" class="share-status">
            <span class="spinner-border spinner-border-sm"></span>
            <span>Preparing link...</span>
          </div>

          <div v-else-if="errorMsg" class="share-error">
            {{ errorMsg }}
          </div>

          <div v-else-if="shareUrl" class="share-link-box">
            <input
              type="text"
              class="share-url-input"
              :value="shareUrl"
              readonly
              @click="$event.target.select()"
            />
            <button type="button" class="share-copy-btn" @click="handleCopy">
              <i :class="copied ? 'icofont-check' : 'icofont-ui-copy'"></i>
              <span>{{ copied ? 'Copied' : 'Copy' }}</span>
            </button>
          </div>
        </div>

        <div class="share-modal-footer" v-if="shareUrl && !loading">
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
import { getShareToken, buildShareUrl, copyText } from "@/util/share";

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
      loading: false,
      errorMsg: "",
      shareUrl: "",
      copied: false,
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
      this.shareUrl = "";

      if (!this.surname) {
        this.errorMsg = "Open a family tree first to share.";
        return;
      }

      this.loading = true;
      try {
        const token = await getShareToken(this.surname);
        this.shareUrl = buildShareUrl(this.surname, token, {
          type: this.type,
          params: this.params,
        });
      } catch (err) {
        if (err.response && err.response.status === 403) {
          this.errorMsg = "Please unlock this family with a PIN or share link first.";
        } else {
          this.errorMsg =
            (err.response && err.response.data && err.response.data.message) ||
            "Could not get share link. Please try again.";
        }
      } finally {
        this.loading = false;
      }
    },
    closeModal() {
      this.isOpen = false;
    },
    async handleCopy() {
      if (!this.shareUrl) return;
      await copyText(this.shareUrl);
      this.copied = true;
      setTimeout(() => (this.copied = false), 2000);
    },
    handleWhatsApp() {
      const text = encodeURIComponent(`${this.message || this.shareLabel}\n${this.shareUrl}`);
      window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
    },
    async handleNativeShare() {
      try {
        await navigator.share({
          title: this.shareLabel,
          text: this.message || this.shareLabel,
          url: this.shareUrl,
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
  background: rgba(0, 0, 0, 0.72);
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

.share-status {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-muted);
  padding: 6px 0;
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
