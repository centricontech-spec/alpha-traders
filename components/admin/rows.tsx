import { move, remove } from "@/app/admin/actions";
import { Confirm } from "./ui";

/** Up, down and delete for one row of editable content. */
export function RowTools({ table, id, back, group, order = true }: { table: string; id: number; back: string; group?: number; order?: boolean }) {
  const hidden = (
    <>
      <input type="hidden" name="table" value={table} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="back" value={back} />
      {group && <input type="hidden" name="group" value={group} />}
    </>
  );
  return (
    <div className="ad-row">
      {order && (
        <form action={move} className="ad-row">
          {hidden}
          <button className="ef-btn ef-btn--quiet" name="dir" value="up" aria-label="Move up">
            ↑
          </button>
          <button className="ef-btn ef-btn--quiet" name="dir" value="down" aria-label="Move down">
            ↓
          </button>
        </form>
      )}
      <Confirm label="Delete">
        <form action={remove}>
          {hidden}
          <button className="ef-btn">Yes, delete</button>
        </form>
      </Confirm>
    </div>
  );
}
