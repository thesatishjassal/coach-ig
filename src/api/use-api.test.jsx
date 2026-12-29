import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useApi, useSend } from "./use-api";

/** A call that answers when the test says so. */
function slowCall() {
  const waiting = [];
  const call = vi.fn(() => new Promise((done, fail) => waiting.push({ done, fail })));
  return { call, waiting };
}

describe("useApi", () => {
  it("loads, then shows the answer", async () => {
    const { result } = renderHook(() => useApi(async () => ["yoga"], []));
    expect(result.current).toMatchObject({ loading: true, data: undefined, error: null });
    await waitFor(() => expect(result.current.data).toEqual(["yoga"]));
    expect(result.current.loading).toBe(false);
  });

  it("says what went wrong, and recovers", async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error("Busy")).mockResolvedValue("ok");
    const { result } = renderHook(() => useApi(load, []));
    await waitFor(() => expect(result.current.error?.message).toBe("Busy"));
    await act(() => result.current.reload());
    expect(result.current).toMatchObject({ data: "ok", error: null });
  });

  it("asks again for a new coach, and ignores the old coach's late answer", async () => {
    const { call, waiting } = slowCall();
    const { result, rerender } = renderHook(({ slug }) => useApi(() => call(slug), [slug]), {
      initialProps: { slug: "ana" },
    });
    await waitFor(() => expect(call).toHaveBeenCalledWith("ana"));
    rerender({ slug: "ben" });
    await waitFor(() => expect(call).toHaveBeenCalledWith("ben"));
    await act(async () => waiting[1].done("Ben"));
    await act(async () => waiting[0].done("Ana"));
    expect(result.current.data).toBe("Ben");
  });

  it("starts from what the page has, then keeps it fresh while the tab is in view", async () => {
    vi.useFakeTimers();
    const load = vi.fn(async () => "new");
    const { result } = renderHook(() => useApi(load, [], { initial: "old", every: 10_000 }));
    await act(() => vi.advanceTimersByTimeAsync(9_000));
    expect(load).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ data: "old", loading: false });

    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(load).not.toHaveBeenCalled();
    hidden.mockRestore();
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(result.current.data).toBe("new");
  });

  it("keeps a saved change when an older refresh arrives after it", async () => {
    const { call, waiting } = slowCall();
    const { result } = renderHook(() => useApi(call, [], { initial: "before" }));
    let refresh;
    act(() => void (refresh = result.current.reload()));
    await act(() =>
      result.current.change(
        async () => ({ state: "saved" }),
        (a) => a.state,
      ),
    );
    expect(result.current.data).toBe("saved");
    await act(async () => {
      waiting[0].done("before");
      await refresh;
    });
    expect(result.current.data).toBe("saved");
  });

  it("leaves the page as it was when a change is refused", async () => {
    const { result } = renderHook(() => useApi(async () => "x", [], { initial: "before" }));
    const refused = async () => {
      throw new Error("No");
    };
    await act(() => expect(result.current.change(refused)).rejects.toThrow("No"));
    expect(result.current.data).toBe("before");
  });
});

describe("useSend", () => {
  it("is busy while sending, then answers", async () => {
    const { call, waiting } = slowCall();
    const { result } = renderHook(() => useSend(call));
    let sent;
    act(() => void (sent = result.current.send("ana", { stars: 5 })));
    expect(result.current.busy).toBe(true);
    expect(call).toHaveBeenCalledWith("ana", { stars: 5 });
    /* a server may answer with nothing at all */
    await act(async () => waiting[0].done(null));
    expect(await sent).toBe(true);
    expect(result.current.busy).toBe(false);
  });

  it("shows the reason when it's refused", async () => {
    const { call, waiting } = slowCall();
    const { result } = renderHook(() => useSend(call));
    let sent;
    act(() => void (sent = result.current.send()));
    await act(async () => waiting[0].fail(new Error("That email is already used")));
    expect(await sent).toBeUndefined();
    expect(result.current).toMatchObject({ busy: false, error: "That email is already used" });
  });
});
