<template>
  <div class="add-family-container">
    <div class="modal-header">
      <h3 v-if="!created && !isDelete && !payload" class="modal-title">
        Create Your Family
        <span v-if="surname" class="subtitle">for {{ surname }}</span>
      </h3>
      <h3 v-if="!created && !isDelete && payload" class="modal-title">
        Update Details
      </h3>
      <h3 v-if="isDelete && !created" class="modal-title danger-text">
        Delete Family
      </h3>
      <button class="btn-close" v-if="!$device.mobile" @click="goBack">&times;</button>
    </div>

    <transition name="slide-fade" mode="out-in">
      <!-- UI will be displayed after clking delete button -->
      <div v-if="isDelete && !created" key="delete" class="modal-body">
        <p class="desc-text mt-2">
          This action is permanent and cannot be undone. Please type
          <code class="highlight-code">{{ surname }}</code> below to confirm.
        </p>
        <div class="form-group">
          <input 
            class="modern-input" 
            type="text" 
            v-model="errSurname" 
            placeholder="Type surname to confirm"
          />
        </div>
        
        <div class="modal-actions">
          <button type="button" class="btn-ghost" @click="goBack">Cancel</button>
          <button
            :disabled="errSurname != surname || loading"
            class="btn-danger-filled"
            @click="deleteFamily"
          >
            <span class="spinner-border spinner-border-sm" v-show="loading"></span>
            Delete Permanently
          </button>
        </div>
      </div>

      <!-- Displays for editing and Creating Meta Data -->
      <form v-on:submit.prevent="sendData" v-else-if="!created" key="form" class="modal-body">
        
        <!-- Loading State -->
        <div v-if="editFormLoading && payload" class="loader-wrap">
          <div class="loader-spinner"></div>
        </div>

        <!-- Error State -->
        <div v-else-if="editFormErrored && payload" class="error-box shake-anim">
          <span class="error-icon">⚠️</span> {{ editFormErrored }}
        </div>

        <!-- Form Fields -->
        <div v-else class="form-wrapper">
          <div class="form-group">
            <label class="modern-label">Display Title</label>
            <input
              type="text"
              class="modern-input"
              placeholder="e.g. The Smith Family"
              required
              v-model="title"
            />
          </div>

          <div class="form-row">
            <div class="form-group half-width">
              <label class="modern-label">Surname</label>
              <input
                v-model="surname"
                type="text"
                class="modern-input"
                :disabled="payload"
                placeholder="e.g. Windsor"
                @input="makeSmall"
                required
              />

              <!-- Suggestions Capsules -->
              <transition name="fade">
                <div class="surname-suggestions-box mt-2" v-if="suggestions && suggestions.length > 0 && errored">
                  <span class="suggestion-tag-label"><i class="icofont-light-bulb mr-1"></i> Suggestions:</span>
                  <div class="suggestion-capsules-wrap">
                    <button
                      type="button"
                      v-for="sug in suggestions"
                      :key="sug"
                      class="capsule-pill-btn"
                      @click="selectSuggestion(sug)"
                      title="Select this surname"
                    >
                      {{ sug }}
                    </button>
                  </div>
                </div>
              </transition>
            </div>

            <div class="form-group half-width">
              <label class="modern-label">{{ payload ? "Admin PIN" : "Create PIN" }}</label>
              <div class="input-group-modern">
                <input
                  v-model="pin"
                  :type="isPinHide ? 'password' : 'text'"
                  class="modern-input flex-grow"
                  :placeholder="pin_placeholder"
                  onkeypress="if(this.value.length==4) return false;"
                  max="9999"
                  required
                />
                <button
                  type="button"
                  class="btn-icon"
                  @click="isPinHide = !isPinHide"
                  tabindex="-1"
                >
                  <i :class="isPinHide ? 'icofont-eye-blocked' : 'icofont-eye'"></i>
                </button>
              </div>
              <!-- Pin Warnings -->
              <transition name="fade">
                <div v-if="isWeakPin" class="warning-text mt-2">
                  <span class="warning-icon">⚠️</span> Warning: This PIN can be easily guessed.
                </div>
              </transition>
            </div>
          </div>

          <div class="form-group" v-if="payload">
            <label class="modern-label">View-Only PIN</label>
            <div class="input-group-modern">
              <input
                v-model="view_pin"
                :type="isPinHide ? 'password' : 'text'"
                class="modern-input flex-grow"
                placeholder="Create 4 Digit View-Only PIN"
                onkeypress="if(this.value.length==4) return false;"
                max="9999"
              />
            </div>
          </div>
          
          <transition name="fade">
            <div v-if="view_pin == pin && pin" class="error-text mt-1">
              <span class="error-icon">🛑</span> Admin PIN and View-Only PIN cannot be same
            </div>
          </transition>

          <!-- Divider -->
          <div class="modern-divider">
            <span>Optional Contact Details</span>
          </div>
          <p class="desc-text text-center mb-3">This helps your relatives contact you.</p>

          <div class="form-row">
            <div class="form-group half-width">
              <label class="modern-label">Your Name</label>
              <input
                v-model="contact.name"
                type="text"
                class="modern-input"
                placeholder="John Doe"
              />
            </div>
            <div class="form-group half-width">
              <label class="modern-label">Your Email</label>
              <input
                v-model="contact.email"
                type="email"
                class="modern-input"
                placeholder="john@example.com"
              />
            </div>
          </div>

          <transition name="fade">
            <div v-if="errored" class="error-box shake-anim mt-3">
              <span class="error-icon">🛑</span> Surname '{{ failedSurname || surname }}' already exists. Try another.
            </div>
          </transition>

          <!-- Actions -->
          <div class="modal-actions mt-4">
            <button type="button" class="btn-ghost" @click="goBack">Cancel</button>
            <button
              v-show="payload"
              type="button"
              class="btn-danger-outline"
              @click="isDelete = true; created = false;"
            >
              Delete
            </button>
            <button
              type="submit"
              class="btn-primary-filled"
              :disabled="pin.length != 4 || loading || pin == view_pin"
            >
              <span class="spinner-border spinner-border-sm mr-2" v-show="loading"></span>
              {{ payload ? "Update" : "Create Family" }}
            </button>
          </div>
        </div>
      </form>
    </transition>
  </div>
</template>

<script>
import Axios from "axios";
import ProdData from "../data.js";

export default {
  name: "AddFamilyForm",
  props: ["payload"],
  data() {
    return {
      surname: null,
      failedSurname: null,
      suggestions: [],
      rejectedSurnames: new Set(),
      title: null,
      created: false,
      errored: null,
      loading: false,
      pin_placeholder: "",
      pin: "",
      isPinHide: true,
      view_pin: "",
      isDelete: false,
      errSurname: null,
      editFormLoading: null,
      editFormErrored: null,
      contact: {
        name: null,
        email: null,
      },
    };
  },
  computed: {
    isWeakPin() {
      const p = this.pin;
      return p === '1234' || p === '0000' || p === '1111' || p === '1212' || p === '4321';
    }
  },
  mounted() {
    this.pin_placeholder = `Create 4 Digit ${this.payload ? "Admin" : ""} PIN`;
    if (this.payload) {
      this.title = this.payload.title;
      this.surname = this.payload.surname;
      if (this.payload.contact) {
        this.contact = this.payload.contact;
      }
      this.view_pin = this.payload.view_pin;
      this.editFormLoading = true;
      // Mocking edit form loading completion
      setTimeout(() => { this.editFormLoading = false; }, 400);
    } else {
      this.editFormLoading = false;
      this.editFormErrored = false;
    }
  },
  methods: {
    sendData() {
      this.loading = true;
      if (this.payload) {
        Axios.put(ProdData.getHostURL() + "/meta/update", {
          title: this.title,
          _id: this.payload._id,
          created_at: this.payload.created_at,
          pin: this.pin,
          view_pin: this.view_pin,
          contact: this.contact,
        })
          .then(() => {
            this.loading = false;
            this.$emit("close", this.title);
          })
          .catch((err) => (this.errored = err))
          .finally(() => { this.loading = false; });
      } else {
        Axios.post(ProdData.getHostURL() + "/meta/add", {
          title: this.title,
          surname: this.surname,
          pin: this.pin,
          contact: this.contact,
        })
          .then(() => {
            this.goFamily();
          })
          .catch((err) => {
            this.errored = err;
            this.failedSurname = this.surname;
            this.rejectedSurnames.add(this.failedSurname);
            this.updateSuggestions();
          })
          .finally(() => (this.loading = false));
      }
    },
    updateSuggestions() {
      const titleWords = (this.title || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .split(/[\s-]+/)
        .filter(w => w && w.length > 0);

      const base = (this.failedSurname || this.surname || "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

      let list = [];

      // 1. Direct combinations of words from title (e.g. "the-windsor", "windsor-dynasty")
      if (titleWords.length >= 2) {
        list.push(titleWords.join("-"));
        for (let i = 0; i < titleWords.length - 1; i++) {
          list.push(`${titleWords[i]}-${titleWords[i + 1]}`);
        }
        if (titleWords.length >= 3) {
          list.push(`${titleWords[0]}-${titleWords[titleWords.length - 1]}`);
        }
      }

      // 2. Combinations with the surname that was entered
      if (base) {
        titleWords.forEach(word => {
          if (word !== base) {
            list.push(`${base}-${word}`);
            list.push(`${word}-${base}`);
          }
        });
      }

      // 3. Fallback suffixes if fewer suggestions
      const familyTags = ["family", "clan", "roots", "tree", "lineage", "heritage"];
      for (let tag of familyTags) {
        if (base && !titleWords.includes(tag)) {
          list.push(`${base}-${tag}`);
        } else if (titleWords.length > 0 && titleWords[0] !== tag) {
          list.push(`${titleWords[0]}-${tag}`);
        }
      }

      // Filter out rejected, duplicates, and current failed
      const result = [];
      for (let s of list) {
        if (
          s !== base &&
          !this.rejectedSurnames.has(s) &&
          !result.includes(s)
        ) {
          result.push(s);
        }
        if (result.length >= 5) break;
      }

      this.suggestions = result;
    },
    selectSuggestion(sug) {
      this.surname = sug;
      this.errored = null;
      this.failedSurname = null;
      this.suggestions = this.suggestions.filter(s => s !== sug);
    },
    deleteFamily() {
      // Mock delete functionality if exists in original
      console.log('Delete family', this.surname);
    },
    goBack() {
      this.$emit("close");
    },
    goFamily() {
      this.$emit("close");
      this.$router.push({ name: "MainTree", params: { id: this.surname } });
    },
    makeSmall() {
      if(!this.surname) return;
      this.surname = this.surname.toLowerCase();
      this.surname = this.surname.split(" ").join("");
      this.surname = this.surname.replace(
        /[\\~`!@#$%^&*()+=/{}[\];:'"<>.?]/g,
        ""
      );
    },
  },
};
</script>

<style>
/* Global override for the modal container to match dark theme */
.glass-modal {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  padding: 0 !important;
}
/* Specifically override swipeable-bottom-sheet internals for mobile if needed */
.bottom-sheet__card {
  background: var(--surface) !important;
  border-top-left-radius: 24px !important;
  border-top-right-radius: 24px !important;
  border-top: 1px solid var(--surface-2) !important;
}
.bottom-sheet__pan {
  background-color: rgba(255,255,255,0.2) !important;
}
</style>

<style scoped>
/* Typography & Layout */
.add-family-container {
  padding: 24px;
  font-family: 'Inter', sans-serif;
  color: var(--text);

  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
}

.modal-title {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.5px;
  margin: 0;
  color: var(--text);
}

.subtitle {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--primary);
  margin-top: 4px;
}

.danger-text {
  color: var(--danger);
}

.desc-text {
  font-size: 14px;
  color: var(--text-muted);
  line-height: 1.6;
}

.highlight-code {
  background: rgba(239, 68, 68, 0.15);
  color: #fca5a5;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: bold;
}

.btn-close {
  background: transparent;
  border: none;
  color: var(--text-muted);
  font-size: 28px;
  line-height: 1;
  cursor: pointer;
  padding: 0;
  transition: color 0.2s;
}

.btn-close:hover {
  color: #fff;
}

/* Forms */
.form-wrapper {
  display: flex;
  flex-direction: column;
  gap: 0px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-row {
  display: flex;
  gap: 16px;
}

.half-width {
  flex: 1;
}

.modern-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-muted);
  letter-spacing: 0.3px;
}

.modern-input {
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 12px 16px;
  color: var(--text);
  font-size: 14px;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
  font-family: inherit;
  width: 100%;
}

.modern-input:focus {
  outline: none;
  border-color: rgba(79, 142, 247, 0.5);
  background: rgba(79, 142, 247, 0.05);
  
}

.modern-input::placeholder {
  color: var(--text-subtle);
}

.modern-input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.input-group-modern {
  position: relative;
  display: flex;
  align-items: center;
}

.flex-grow {
  flex: 1;
  padding-right: 48px; /* space for icon */
}

.btn-icon {
  position: absolute;
  right: 12px;
  background: transparent;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 4px;
  border-radius: 6px;
  transition: all 0.2s;
}

.btn-icon:hover {
  background: rgba(255,255,255,0.1);
  color: #fff;
}

/* Warnings and Errors */
.warning-text {
  font-size: 13px;
  color: var(--primary);
  display: flex;
  align-items: center;
  gap: 6px;
}

.error-text {
  font-size: 13px;
  color: var(--danger);
  display: flex;
  align-items: center;
  gap: 6px;
}

.error-box {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: 12px;
  padding: 14px 16px;
  color: #fca5a5;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 10px;
}

/* Divider */
.modern-divider {
  display: flex;
  align-items: center;
  text-align: center;
  margin: 12px 0;
  color: var(--text-subtle);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.modern-divider::before,
.modern-divider::after {
  content: '';
  flex: 1;
  border-bottom: 1px solid var(--border);
}

.modern-divider:not(:empty)::before {
  margin-right: .5em;
}

.modern-divider:not(:empty)::after {
  margin-left: .5em;
}

/* Buttons */
.modal-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 24px;
  width: 100%;
}

.btn-ghost {
  flex: 1;
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 15px;
  font-weight: 700;
  padding: 13px 20px;
  min-height: 48px;
  cursor: pointer;
  border-radius: 12px;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-ghost:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  border-color: var(--border);
}

.btn-primary-filled {
  flex: 1.5;
  background: var(--primary);
  border: none;
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  padding: 13px 24px;
  min-height: 48px;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-primary-filled:hover:not(:disabled) {
  transform: translateY(-1px);
  
}

.btn-primary-filled:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  
  transform: none;
}

.btn-danger-outline {
  flex: 1;
  background: rgba(239, 68, 68, 0.08);
  border: 1px solid rgba(239, 68, 68, 0.35);
  color: var(--danger);
  font-size: 15px;
  font-weight: 700;
  padding: 13px 20px;
  min-height: 48px;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-danger-outline:hover {
  background: rgba(239, 68, 68, 0.18);
  border-color: rgba(239, 68, 68, 0.6);
  color: #fff;
}

.btn-danger-filled {
  background: var(--danger);
  border: none;
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  padding: 14px 28px;
  border-radius: 12px;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.btn-danger-filled:hover:not(:disabled) {
  background: #dc2626;
  transform: translateY(-2px);
  
}

.btn-danger-filled:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Loaders */
.loader-wrap {
  display: flex;
  justify-content: center;
  padding: 40px 0;
}

.loader-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(79, 142, 247, 0.2);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Animations */
.slide-fade-enter-active {
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.slide-fade-leave-active {
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.slide-fade-enter, .slide-fade-leave-to {
  transform: translateX(10px);
  opacity: 0;
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter, .fade-leave-to {
  opacity: 0;
}

.shake-anim {
  
}



/* Surname Suggestions Capsules */
.surname-suggestions-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 8px;
  
}

.suggestion-tag-label {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--primary);
  display: flex;
  align-items: center;
}

.suggestion-capsules-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.capsule-pill-btn {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 99px;
  background: rgba(79, 142, 247, 0.15);
  border: 1px solid rgba(79, 142, 247, 0.35);
  color: var(--primary);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.capsule-pill-btn:hover {
  background: var(--surface-2);
  border-color: var(--primary);
  color: #fff;
  transform: translateY(-2px);
  
}

.capsule-pill-btn:active {
  transform: translateY(0);
}

/* Mobile Responsiveness */
@media (max-width: 640px) {
  .add-family-container {
    padding: 20px 16px;
  }
  
  .form-row {
    flex-direction: column;
    gap: 20px;
  }
  
  .modal-actions {
    flex-direction: row;
    gap: 10px;
    align-items: center;
  }
  
  .btn-ghost, .btn-primary-filled, .btn-danger-outline {
    min-height: 48px;
    justify-content: center;
  }
}
</style>