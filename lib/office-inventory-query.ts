import {office} from "./admin";
import type {Page} from "./store";
import {readOfficeInventory,type InventoryRow} from "./office-inventory";

export const loadInventoryIndex=(signal:AbortSignal)=>
  readOfficeInventory(pageNumber=>office<Page<InventoryRow>>(`inventory?pageSize=50&pageNumber=${pageNumber}`,{signal}));
