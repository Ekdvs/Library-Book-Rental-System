import { paginationQuery , emptyToUndefined,} from "./common.js";
import { z } from "zod";

export const listOrdersQuery = paginationQuery;


export const adminOrdersQuery = paginationQuery.extend({
  status: emptyToUndefined(z.enum(["rented", "returned"]).optional()),
});