/** Works out the whole page, or the whole list of sessions, with one unsaved change in it. */
import * as Store from "@/lib/domain/booking";
import * as Types from "@/lib/domain/page-content";

/** What savePage expects: every part of the page, plus the coach's name. */
export function pageWith(state, { name, ...patch }) {
  return { ...Types.fill({ ...state.page, ...patch }), name: name || state.account.name };
}

export function servicesWith(services, changed) {
  return Store.byId(services, changed.id)
    ? services.map((service) => (service.id === changed.id ? changed : service))
    : [...services, changed];
}

/** The public page as it would look if the open form were saved. */
export function previewView(state, draft, now) {
  const { name, ...page } = pageWith(state, draft?.page ?? {});
  const services = draft?.service
    ? servicesWith(state.services, {
        ...draft.service,
        id: draft.service.id || "new",
        on: true,
        name: draft.service.name || "New session",
        minutes: Math.max(5, +draft.service.minutes || 60),
        price: +draft.service.price || 0,
      })
    : state.services;
  return Store.publicView(
    {
      ...state,
      services,
      page: page,
      account: { ...state.account, name },
    },
    now,
  );
}
