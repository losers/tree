<template>
  <div class="finder-page">
    <div class="card-panel mt-3 p-4">
      <div class="header-row mb-3">
        <h3 class="page-title m-0">Find Relation</h3>
        <ShareButton
          v-if="p1 && p2 && same === false"
          type="relation"
          :params="{ p1: p1.value, p2: p2.value, lang }"
          :label="`Relation: ${p1.label} & ${p2.label}`"
          :message="`See how ${p2.label} is related to ${p1.label}${relationName ? ' (' + relationName + ')' : ''}:`"
          compact
        />
      </div>

      <div class="row align-items-center justify-content-center">
        <div class="col-md-auto text-md-right mb-2 mb-md-0" v-if="!$device.mobile">
          <span class="field-label">Person 1:</span>
        </div>
        <div class="col-12 col-md-3 mb-3 mb-md-0">
          <vSelect
            :options="names"
            v-model="p1"
            @input="onP1Input"
            placeholder="Pick first person"
            class="dark-vselect"
          ></vSelect>
        </div>

        <div class="col-md-auto text-md-right mb-2 mb-md-0" v-if="!$device.mobile">
          <span class="field-label">Person 2:</span>
        </div>
        <div class="col-12 col-md-3 mb-3 mb-md-0">
          <vSelect
            :options="names"
            v-model="p2"
            placeholder="Pick second person"
            class="dark-vselect"
          ></vSelect>
        </div>

        <div class="col-12 col-md-auto mt-2 mt-md-0 text-center">
          <button class="btn-primary-flat" @click="submit" :disabled="!(p1 && p2)">
            Show Relation
          </button>
        </div>
      </div>
    </div>

    <div class="text-center mt-4">
      <div v-if="same == null" class="card-panel p-4 mx-auto" style="max-width: 520px;">
        <i class="icofont-connection empty-icon"></i>
        <h4 class="mt-3 mb-2 empty-heading">How are two people related?</h4>
        <p class="empty-desc mb-0">Pick two people above to see how they connect in your family tree.</p>
      </div>

      <div v-else-if="same" class="card-panel p-4 mx-auto" style="max-width: 480px;">
        <img
          src="@/assets/same.jpg"
          style="max-height: 220px; border-radius: 10px; max-width: 100%;"
          alt="Same person"
        />
        <h4 class="mt-3 mb-1" style="color: var(--danger);">Same person</h4>
        <p class="empty-desc mb-0">Please pick two different people.</p>
      </div>

      <div v-else class="card-panel p-4">
        <p class="result-text mb-2">
          <strong>{{ p.p2.label }}</strong> is <strong>{{ p.p1.label }}</strong>'s
          <span v-if="loading" class="ml-2" style="color: var(--primary);">
            <span class="spinner-border spinner-border-sm mr-1"></span>
            Checking...
          </span>
          <span v-else class="ml-1 relationName">{{ relationName }}</span>
        </p>

        <button class="btn-outline-flat mt-1" @click="opts = !opts">
          Language: {{ langLabel }}
        </button>

        <div v-show="opts" class="lang-pills mt-3">
          <label class="lang-pill">
            <input type="radio" v-model="lang" value="western" name="lang" />
            <span>English</span>
          </label>
          <label class="lang-pill">
            <input type="radio" v-model="lang" value="telugu" name="lang" />
            <span>Telugu</span>
          </label>
          <label class="lang-pill">
            <input type="radio" v-model="lang" value="hindi" name="lang" />
            <span>Hindi</span>
          </label>
          <label class="lang-pill">
            <input type="radio" v-model="lang" value="tamil" name="lang" />
            <span>Tamil</span>
          </label>
          <label class="lang-pill">
            <input type="radio" v-model="lang" value="kannada" name="lang" />
            <span>Kannada</span>
          </label>
        </div>

        <div style="width: 100%; overflow: auto">
          <TreeChart :json="tree" :images="images" style="padding-top: 32px" />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import vSelect from "vue-select";
import "vue-select/dist/vue-select.css";
import Store from "@/store/index";
import Algos from "@/algos/analytics/relation-finder";
import TreeChart from "@/components/TreeChart";
import ShareButton from "@/components/ShareButton";
import axios from "axios";
import ProData from "@/data";
import { loadRelationLang, saveRelationLang } from "@/util/viewer";

export default {
  data() {
    return {
      p1: null,
      p2: null,
      tree: {},
      same: null,
      disable: false,
      relationName: null,
      loading: true,
      p: {},
      lang_selection: false,
      lang: loadRelationLang(),
      opts: false,
      hydratedFromQuery: false,
      p1ManuallySet: false,
      suppressLangSave: false,
    };
  },
  watch: {
    lang(newLang) {
      if (!this.suppressLangSave) {
        saveRelationLang(newLang);
      }
      this.suppressLangSave = false;
      if (this.tree && this.tree.response) {
        this.rName();
      }
    },
    names: {
      immediate: true,
      handler() {
        this.hydrateFromQuery();
        this.hydrateFromViewer();
      },
    },
    viewerId() {
      this.hydrateFromViewer();
    },
  },
  computed: {
    viewerId() {
      return Store.getters.getViewerId;
    },
    langLabel() {
      const map = { western: "English", telugu: "Telugu", hindi: "Hindi", tamil: "Tamil", kannada: "Kannada" };
      return map[this.lang] || this.lang;
    },
    names: {
      get() {
        return Store.getters.getAllMembers;
      },
    },
    images: {
      get() {
        return Store.getters.images;
      },
    },
  },
  methods: {
    hydrateFromQuery() {
      if (this.hydratedFromQuery) return;
      const { p1, p2, lang } = this.$route.query || {};
      if (!p1 || !p2) return;
      if (!this.names || this.names.length === 0) return;

      const m1 = this.names.find((m) => String(m.value) === String(p1));
      const m2 = this.names.find((m) => String(m.value) === String(p2));
      if (!m1 || !m2) return;

      if (lang && ["western", "telugu", "hindi", "tamil", "kannada"].includes(lang)) {
        if (this.lang !== lang) {
          this.suppressLangSave = true;
          this.lang = lang;
        }
      }
      this.p1 = m1;
      this.p2 = m2;
      this.hydratedFromQuery = true;
      this.submit();
    },
    hydrateFromViewer() {
      if (this.hydratedFromQuery || this.p1ManuallySet) return;
      if (!this.viewerId || !this.names || this.names.length === 0) return;

      const viewer = this.names.find((m) => String(m.value) === String(this.viewerId));
      if (!viewer) return;

      if (!this.p1 || String(this.p1.value) !== String(viewer.value)) {
        this.p1 = viewer;
        this.same = null;
      }
    },
    onP1Input() {
      this.p1ManuallySet = true;
    },
    submit() {
      if (this.p.p1 != this.p1 || this.p.p2 != this.p2) {
        if (!(this.p1 && this.p2)) {
          this.same = null;
        } else if (this.p1.value == this.p2.value) {
          this.same = true;
        } else {
          this.loading = true;
          this.same = false;
          this.p.p1 = this.p1;
          this.p.p2 = this.p2;
          this.tree = Algos.getRelationTree(
            Store.getters.getTreeData,
            this.p1.value,
            this.p2.value
          );
          this.allIds = [];
          Algos.getAllIds(this.tree, this.allIds);
          axios
            .post(
              ProData.getHostURL() + "/analytics/" + this.$route.params.id,
              this.allIds
            )
            .then((response) => {
              this.loading = false;
              this.tree.response = response;
              this.rName();
            })
            .catch((error) => {
              console.log(error);
              this.loading = false;
            });
        }
      }
    },
    rName() {
      this.relationName = Algos.findRelationName(
        this.tree,
        this.tree.response.data,
        this.p1.value,
        this.p2.value,
        this.lang
      );
    },
  },
  components: {
    vSelect,
    TreeChart,
    ShareButton,
  },
};
</script>

<style scoped>
.finder-page {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 16px;
}
.card-panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  color: var(--text);
}
.header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.page-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--text);
}
.field-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
}
.empty-icon {
  font-size: 40px;
  color: var(--primary);
}
.empty-heading {
  font-weight: 700;
  color: var(--text);
}
.empty-desc {
  color: var(--text-muted);
  font-size: 14px;
}
.result-text {
  font-size: 18px;
  color: var(--text);
}
.relationName {
  font-weight: 700;
  font-size: 20px;
  color: var(--primary);
}
.btn-primary-flat {
  background: var(--primary);
  border: 1px solid var(--primary);
  color: #ffffff;
  padding: 8px 20px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.btn-primary-flat:hover:not(:disabled) {
  background: var(--primary-hover);
}
.btn-primary-flat:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.btn-outline-flat {
  background: var(--surface-2);
  border: 1px solid var(--border-strong);
  padding: 6px 14px;
  border-radius: 8px;
  color: var(--text);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.btn-outline-flat:hover {
  border-color: var(--primary);
  color: var(--primary);
}
.lang-pills {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}
.lang-pill {
  margin: 0;
}
.lang-pill input {
  display: none !important;
}
.lang-pill span {
  display: inline-block;
  padding: 5px 14px;
  border-radius: 6px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  cursor: pointer;
  color: var(--text-muted);
  font-size: 13px;
}
.lang-pill input:checked + span {
  background: var(--primary);
  border-color: var(--primary);
  color: #ffffff;
}
</style>
