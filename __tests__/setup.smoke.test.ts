describe("workspace smoke test", () => {
  it("runs Jest with mock API enabled by default", () => {
    expect(process.env.EXPO_PUBLIC_USE_MOCK_API).toBe("true");
  });
});
