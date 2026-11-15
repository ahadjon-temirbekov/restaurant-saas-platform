n = int(input())
numbers = []
for i in range(1,n+1):
    numbers.append(i)

for i in numbers:
    for j in range(2, int(i ** 0.5) + 1):
        if i % j == 0:
            break
    else:
        for num in numbers:
            if num % i == 0:
                numbers.remove(num)

print(numbers)
