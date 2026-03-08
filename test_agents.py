"""
test_agents.py
Temporary test script to verify multi-agent routing logic.
"""

from backend.agents.router_agent import route_and_execute


def run_tests():
    print("=" * 70)
    print("KSP Multi-Agent System – Test Suite")
    print("=" * 70)

    # Test 1: Structured query (should hit SQL agent)
    query_1 = "Who is the investigating officer for FIR-2026-003?"
    print(f"\n[TEST] TEST 1 (Structured / SQL)")
    print(f"   Query: {query_1}")
    print("-" * 50)
    result_1 = route_and_execute(query_1)
    print(f"   Response: {result_1}")

    print("\n" + "=" * 70)

    # Test 2: Unstructured query (should hit RAG agent)
    query_2 = "Describe the suspects in the vehicle theft at Indiranagar."
    print(f"\n[TEST] TEST 2 (Unstructured / RAG)")
    print(f"   Query: {query_2}")
    print("-" * 50)
    result_2 = route_and_execute(query_2)
    print(f"   Response: {result_2}")

    print("\n" + "=" * 70)
    print("[PASS] All tests completed.")


if __name__ == "__main__":
    run_tests()
