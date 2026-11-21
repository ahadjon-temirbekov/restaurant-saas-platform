import sys

input = sys.stdin.readline

def main():
    s = input().strip()
    t = input().strip()

    s_list = list(s)
    t_list = list(t)

    for i in range(len(s_list)):
        for j in range(len(t_list)):
            if s_list[i] != t_list[j]:
                print(i,j)
main()