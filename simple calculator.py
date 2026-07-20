def calculate(num1, num2, op):
    if op == "+":
        return num1 + num2
    elif op == "-":
        return num1 - num2
    elif op == "*":
        return num1 * num2
    elif op == "/":
        if num2 == 0:
            return "Cannot divide by zero"
        return num1 / num2
    else:
        return "Invalid operator"


while True:
    print("\n----- Simple Calculator -----")
    print("1. Calculate")
    print("2. Clear")
    print("3. Exit")

    choice = input("Enter your choice: ")

    if choice == "1":
        try:
            num1 = float(input("Enter first number: "))
            op = input("Enter operator (+, -, *, /): ")
            num2 = float(input("Enter second number: "))

            result = calculate(num1, num2, op)
            print("Result =", result)

        except ValueError:
            print("Invalid input! Please enter numbers only.")

    elif choice == "2":
        print("Calculator Cleared")

    elif choice == "3":
        print("Thank You!")
        break

    else:
        print("Invalid Choice")