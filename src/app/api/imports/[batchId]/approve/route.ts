import { accountIdFromRequest, requireAccountAccess } from "@/lib/server/auth";
import { getDb } from "@/lib/server/mongodb";
import { handleApiError, ok, problem } from "@/lib/server/http";
import { importApproveSchema } from "@/lib/server/schemas";
import { reviewImportRowsForAccount } from "@/lib/server/import-review";

interface RouteContext {
  params: Promise<{ batchId: string }> | { batchId: string };
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { batchId } = await context.params;
    const { accountId, account, user } = await requireAccountAccess(accountIdFromRequest(request));
    const payload = importApproveSchema.parse(await request.json());
    const db = await getDb();
    const result = await reviewImportRowsForAccount(db, {
      accountId,
      accountBaseCurrency: account.baseCurrency,
      userId: user.id,
      rows: payload.rows.map((row) => ({ ...row, batchId }))
    });

    if (result.missingBatchIds.length) {
      return problem("Import batch was not found.", 404);
    }

    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
