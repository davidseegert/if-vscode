class Person {
    value = 15;
    getValue() {
        console.log("getValue:", this.value);
    }
    printMsg() {
        console.log("printMsg:", this.value);
        this.getValue();
    }
}

let person1 = new Person();
console.log(person1.value);
person1.getValue();
person1.printMsg();