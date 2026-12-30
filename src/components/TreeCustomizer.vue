<template>
  <div class="customizer-overlay" v-if="isOpen">
    <div class="customizer-backdrop" @click="close"></div>

    <div class="customizer-card" :class="{ 'mobile-card': $device && $device.mobile }">
      <div class="card-header">
        <h4 class="card-title">Tree Look</h4>
        <button class="btn-close" @click="close" title="Close" aria-label="Close">
          <i class="icofont-close-line"></i>
        </button>
      </div>

      <div class="card-body">
        <!-- Box Style -->
        <div class="setting-section">
          <div class="section-heading">Card Box</div>

          <div class="switch-row">
            <div>
              <div class="switch-title">Show boxes</div>
              <div class="switch-desc">Put each person inside a simple card</div>
            </div>
            <label class="toggle-switch">
              <input
                type="checkbox"
                :checked="customization.hasBox"
                @change="updateProperty('hasBox', $event.target.checked)"
              />
              <span class="toggle-slider"></span>
            </label>
          </div>

          <div v-if="customization.hasBox" class="box-subsettings mt-3">
            <label class="section-label">Layout</label>
            <div class="btn-toggle-pair">
              <button
                type="button"
                class="toggle-choice-btn"
                :class="{ active: customization.boxOrientation === 'vertical' }"
                @click="updateProperty('boxOrientation', 'vertical')"
              >
                Top &amp; Bottom
              </button>
              <button
                type="button"
                class="toggle-choice-btn"
                :class="{ active: customization.boxOrientation === 'horizontal' }"
                @click="updateProperty('boxOrientation', 'horizontal')"
              >
                Side by Side
              </button>
            </div>

            <div class="section-row mt-3">
              <label class="section-label">Corner roundness</label>
              <span class="val-badge">{{ customization.boxRadius }}px</span>
            </div>
            <input
              type="range"
              min="0"
              max="28"
              step="2"
              :value="customization.boxRadius"
              @input="updateProperty('boxRadius', Number($event.target.value))"
              class="clean-slider"
            />

            <label class="section-label mt-3">Box border</label>
            <div class="pill-group">
              <button
                v-for="b in borderStyles"
                :key="'box-' + b.id"
                class="pill-btn"
                :class="{ active: customization.boxBorderStyle === b.id }"
                @click="updateProperty('boxBorderStyle', b.id)"
              >
                {{ b.label }}
              </button>
            </div>
          </div>
        </div>

        <!-- Photo Style -->
        <div class="setting-section">
          <div class="section-heading">Photos</div>

          <div class="section-row">
            <label class="section-label">Photo size</label>
            <span class="val-badge">{{ customization.photoSize }}px</span>
          </div>
          <input
            type="range"
            min="44"
            max="100"
            step="4"
            :value="customization.photoSize"
            @input="updateProperty('photoSize', Number($event.target.value))"
            class="clean-slider"
          />

          <div class="section-row mt-3">
            <label class="section-label">Photo shape</label>
            <span class="val-badge">{{ imageRadiusLabel }}</span>
          </div>
          <input
            type="range"
            min="0"
            max="50"
            step="5"
            :value="customization.photoRadius"
            @input="updateProperty('photoRadius', Number($event.target.value))"
            class="clean-slider"
          />

          <label class="section-label mt-3">Photo border</label>
          <div class="pill-group">
            <button
              v-for="b in borderStyles"
              :key="'img-' + b.id"
              class="pill-btn"
              :class="{ active: customization.imageBorderStyle === b.id }"
              @click="updateProperty('imageBorderStyle', b.id)"
            >
              {{ b.label }}
            </button>
          </div>
        </div>

        <!-- Spacing & Background -->
        <div class="setting-section">
          <div class="section-heading">Spacing &amp; Background</div>

          <label class="section-label">Background</label>
          <div class="pill-group">
            <button
              v-for="d in bgDetailings"
              :key="d.id"
              class="pill-btn"
              :class="{ active: customization.bgDetailing === d.id }"
              @click="updateProperty('bgDetailing', d.id)"
            >
              {{ d.label }}
            </button>
          </div>

          <label class="section-label mt-3">Frame</label>
          <div class="pill-group">
            <button
              v-for="f in canvasFrames"
              :key="f.id"
              class="pill-btn"
              :class="{ active: customization.canvasFrame === f.id }"
              @click="updateProperty('canvasFrame', f.id)"
            >
              {{ f.label }}
            </button>
          </div>

          <div class="section-row mt-3">
            <label class="section-label">Side spacing</label>
            <span class="val-badge">{{ customization.nodeHGap }}px</span>
          </div>
          <input
            type="range"
            min="8"
            max="40"
            step="2"
            :value="customization.nodeHGap"
            @input="updateProperty('nodeHGap', Number($event.target.value))"
            class="clean-slider"
          />

          <div class="section-row mt-3">
            <label class="section-label">Row spacing</label>
            <span class="val-badge">{{ customization.nodeVGap }}px</span>
          </div>
          <input
            type="range"
            min="30"
            max="80"
            step="5"
            :value="customization.nodeVGap"
            @input="updateProperty('nodeVGap', Number($event.target.value))"
            class="clean-slider"
          />
        </div>
      </div>

      <div class="card-footer">
        <button class="footer-btn btn-reset" @click="resetDefaults">
          Reset
        </button>
        <button class="footer-btn btn-done" @click="close">
          Done
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import {
  BORDER_STYLES,
  BG_DETAILINGS,
  CANVAS_FRAMES,
  computeCardStyle,
} from "@/util/treeThemes";

export default {
  name: "TreeCustomizer",
  props: {
    isOpen: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      borderStyles: BORDER_STYLES,
      bgDetailings: BG_DETAILINGS,
      canvasFrames: CANVAS_FRAMES,
    };
  },
  computed: {
    customization() {
      return this.$store.state.treeCustomization;
    },
    imageRadiusLabel() {
      const r = Number(this.customization.photoRadius);
      if (r >= 45) return "Circle";
      if (r <= 5) return "Square";
      return "Rounded";
    },
  },
  methods: {
    updateProperty(key, value) {
      const updated = { ...this.customization, [key]: value };
      if (key === "hasBox" || key === "boxOrientation") {
        updated.cardStyle = computeCardStyle(updated.hasBox, updated.boxOrientation);
      }
      this.$store.commit("setTreeCustomization", updated);
      this.$store.dispatch("updateTreeCustomization", updated);
    },
    resetDefaults() {
      this.$store.commit("resetTreeCustomization");
      this.$store.dispatch("resetTreeCustomization");
    },
    close() {
      this.$emit("close");
    },
  },
};
</script>

<style scoped>
.customizer-overlay {
  position: fixed;
  inset: 0;
  z-index: 1050;
  display: flex;
  justify-content: flex-end;
}

.customizer-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(15, 23, 42, 0.4);
}

.customizer-card {
  position: relative;
  width: 340px;
  max-width: 92vw;
  height: 100%;
  background: var(--surface);
  border-left: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  color: var(--text);
  z-index: 2;
}

.customizer-card.mobile-card {
  width: 100%;
  max-width: 100vw;
  height: auto;
  max-height: 85vh;
  margin-top: auto;
  border-left: none;
  border-top: 1px solid var(--border);
  border-radius: 16px 16px 0 0;
}

.card-header {
  padding: 14px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--border);
}

.card-title {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--text);
}

.btn-close {
  background: transparent;
  border: none;
  color: var(--text-subtle);
  width: 32px;
  height: 32px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 18px;
}

.btn-close:hover {
  background: var(--surface-2);
  color: var(--text);
}

.card-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px 18px;
}

.setting-section {
  margin-bottom: 20px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--border);
}

.setting-section:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.section-heading {
  font-size: 14px;
  font-weight: 700;
  color: var(--text);
  margin-bottom: 12px;
}

.section-label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.section-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.section-row .section-label {
  margin-bottom: 0;
}

.val-badge {
  font-size: 12px;
  font-weight: 600;
  color: var(--primary);
}

.btn-toggle-pair {
  display: flex;
  gap: 8px;
}

.toggle-choice-btn {
  flex: 1;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.toggle-choice-btn.active {
  background: var(--primary-soft);
  border-color: var(--primary);
  color: var(--primary);
}

.box-subsettings {
  background: var(--bg);
  padding: 12px;
  border-radius: 8px;
  border: 1px solid var(--border);
}

.pill-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.pill-btn {
  padding: 5px 12px;
  font-size: 12px;
  font-weight: 500;
  border-radius: 6px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text-muted);
  cursor: pointer;
}

.pill-btn.active {
  background: var(--primary);
  color: #ffffff;
  border-color: var(--primary);
}

.clean-slider {
  width: 100%;
  cursor: pointer;
  accent-color: var(--primary);
}

.switch-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.switch-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}

.switch-desc {
  font-size: 12px;
  color: var(--text-subtle);
}

.toggle-switch {
  position: relative;
  display: inline-block;
  width: 40px;
  height: 22px;
  flex-shrink: 0;
}

.toggle-switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.toggle-slider {
  position: absolute;
  cursor: pointer;
  inset: 0;
  background-color: var(--border-strong);
  border-radius: 22px;
  transition: background-color 0.15s ease;
}

.toggle-slider:before {
  position: absolute;
  content: "";
  height: 16px;
  width: 16px;
  left: 3px;
  bottom: 3px;
  background-color: #ffffff;
  border-radius: 50%;
  transition: transform 0.15s ease;
}

.toggle-switch input:checked + .toggle-slider {
  background: var(--primary);
}

.toggle-switch input:checked + .toggle-slider:before {
  transform: translateX(18px);
}

.card-footer {
  padding: 12px 18px;
  border-top: 1px solid var(--border);
  display: flex;
  gap: 10px;
  background: var(--surface);
}

.footer-btn {
  flex: 1;
  padding: 9px 0;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
}

.btn-reset {
  background: var(--surface-2);
  border-color: var(--border);
  color: var(--text);
}

.btn-done {
  background: var(--primary);
  color: #ffffff;
}

.btn-done:hover {
  background: var(--primary-hover);
}
</style>
