"""Coding problems for the DSA round.

Written by hand because a model asked to invent one sometimes gets its own example
wrong, and the candidate sees it on screen. tests/test_core.py solves every one."""

import random

# level, title, statement, example input, example output
_BANK = [
    ("easy", "Pair of payments", "You have a list of UPI payment amounts and a target. Return the positions of the two different payments that add up to the target. Exactly one such pair exists. Try to do better than checking every pair.",
     {"amounts": [250, 100, 400, 150], "target": 550}, [2, 3]),
    ("easy", "First letter not repeated", "You are given a string of lowercase letters. Return the position of the first letter that appears only once, or -1 if every letter repeats.",
     {"text": "aabbcd"}, 4),
    ("easy", "Balanced brackets", "You are given a string containing only the characters ( ) [ ] { }. Return true if every bracket is closed by the right bracket in the right order.",
     {"text": "{[()]}("}, False),
    ("easy", "Best day to sell", "You are given the price of a share on each day. You may buy once and sell once on a later day. Return the largest profit possible, or 0 if there is none.",
     {"prices": [70, 10, 50, 30, 60, 40]}, 50),
    ("easy", "Missing roll number", "A class has roll numbers 1 to n, and the attendance list has all of them except one, in any order. Return the missing roll number. Try to use no extra list or set.",
     {"present": [3, 1, 5, 2]}, 4),
    ("easy", "Second highest marks", "You are given the marks of a class. Return the second highest distinct mark, or -1 if there isn't one. Do it in one pass, without sorting.",
     {"marks": [72, 91, 91, 85]}, 85),
    ("easy", "Merge two queues", "Two ticket queues are each sorted by arrival time. Merge them into one sorted list without using a built-in sort.",
     {"a": [1, 4, 9], "b": [2, 4, 7]}, [1, 2, 4, 4, 7, 9]),
    ("medium", "Longest run without a repeat", "You are given a string. Return the length of the longest stretch of consecutive characters in which no character repeats.",
     {"text": "abcabdcb"}, 4),
    ("medium", "Waiting for a higher price", "You are given a share's price on each day. For each day, return how many days you must wait for a higher price, or 0 if that never happens. Try to do better than checking every later day.",
     {"prices": [30, 20, 25, 40, 10]}, [3, 1, 1, 0, 0]),
    ("medium", "Merge delivery slots", "Each delivery slot is a start and an end time. Merge all slots that overlap or touch, and return the result sorted by start time.",
     {"slots": [[1, 3], [8, 10], [2, 6], [10, 12]]}, [[1, 6], [8, 12]]),
    ("medium", "Payments that add up", "You are given a list of payments, which can be negative for refunds, and a number k. Return how many consecutive stretches of payments add up to exactly k.",
     {"payments": [1, 2, 3, -3, 3], "k": 3}, 5),
    ("medium", "Count the colonies", "You are given a grid of 1s and 0s, where 1 is a house. Houses that touch up, down, left or right belong to the same colony. Return the number of colonies.",
     {"grid": [[1, 1, 0], [0, 0, 1], [1, 0, 1]]}, 3),
    ("medium", "Fewest coins", "You have unlimited coins of the given values. Return the smallest number of coins that make the given amount, or -1 if it can't be made.",
     {"coins": [1, 5, 8], "amount": 10}, 2),
    ("medium", "Top searched", "You are given a list of search words and a number k. Return the k most searched words, most frequent first. No two words are searched equally often.",
     {"words": ["upi", "irctc", "upi", "cricket", "irctc", "upi"], "k": 2}, ["upi", "irctc"]),
]
LEVELS = {"fresher": ("easy",), "1-3": ("easy", "medium"), "3-6": ("medium",), "6+": ("medium",)}


def levels(experience: str, level: int = 0) -> tuple[str, ...]:
    """Which problems suit them, given how the interview has gone so far."""
    return ("medium",) if level > 0 else ("easy",) if level < 0 else LEVELS[experience]


def pick(experience: str, level: int = 0) -> dict:
    _, title, statement, given, output = random.choice([p for p in _BANK if p[0] in levels(experience, level)])
    shown = ", ".join(f"{k} = {v!r}" for k, v in given.items())
    return {"title": title, "statement": statement, "example": f"Input: {shown}\nOutput: {output!r}"}
