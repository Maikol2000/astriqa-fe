import { initialLeads, initialTasks } from "./data.js";

// Keep the legacy key so existing browser data survives the Astriqa rebrand.
const STORAGE_KEY = "orbit-crm-state-v1";
const clone = (value) => JSON.parse(JSON.stringify(value));

function readState() {
  if (typeof window === "undefined") return { leads: clone(initialLeads), tasks: clone(initialTasks) };
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (error) {
    console.warn("Không thể đọc dữ liệu CRM đã lưu:", error);
  }
  return { leads: clone(initialLeads), tasks: clone(initialTasks) };
}

let state = readState();
const listeners = new Set();

function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch (error) { console.warn("Không thể lưu dữ liệu CRM:", error); }
  listeners.forEach((listener) => listener(state));
}

export const store = {
  getState: () => state,
  subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
  addLead(lead) { state.leads = [{ ...lead, id: `l-${crypto.randomUUID()}`, activity: [] }, ...state.leads]; persist(); },
  updateLead(id, patch) { state.leads = state.leads.map((lead) => lead.id === id ? { ...lead, ...patch } : lead); persist(); },
  addTask(task) { state.tasks = [{ ...task, id: `t-${crypto.randomUUID()}`, done: false }, ...state.tasks]; persist(); },
  toggleTask(id) { state.tasks = state.tasks.map((task) => task.id === id ? { ...task, done: !task.done } : task); persist(); },
  importLeads(leads) { state.leads = [...leads, ...state.leads]; persist(); },
  reset() { state = { leads: clone(initialLeads), tasks: clone(initialTasks) }; persist(); },
};
