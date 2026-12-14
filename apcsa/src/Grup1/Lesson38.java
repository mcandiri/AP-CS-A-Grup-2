package Grup1;

public class Lesson38 {

	
	public static boolean isDuplicates(int[]arr) {
		for(int i=0 ; i < arr.length-1 ; i++) {
			for(int j= i+1; j < arr.length ; j++) {
				System.out.println(arr[i] + " " + arr[j]);
//				if(arr[i] == arr[j]) {
//					return true ;
//				}
			}
		}
		return false;
	}
	// Fizz Buzz 
	
	// 1 2 Fizz 4 Buzz Fizz 7 8 Fizz Buzz 11 Fizz 13 14 FizzBuzz 
	
	// 1,6     1 2 3 4 5 6 
	public static String[] fizzBuzz(int start, int end) {
		String[] arr = new String[end - start +1];
		
		for(int i=0 ; i < arr.length ; i++) {
			if( start % 15 == 0) {
				arr[i] = "FizzBuzz";
			}
			else if(start % 5 == 0) {
				arr[i] = "Buzz";
			}
			else if(start % 3 == 0) {
				arr[i] = "Fizz";
			}
			else {
				arr[i] = start + "" ;
			}
			start++;
		}
		
		
		
		return arr;
	}
	
	public static void printArr(String[] arr) {
		System.out.print("{");
		for(int i=0 ; i < arr.length ; i++) {
			if(i < arr.length-1)
				System.out.print(arr[i] + ", ") ;
			else
				System.out.print(arr[i]);
		}
		System.out.println("}");

		
	}
	public static void main(String[] args) {
		
		int[] arr = { 1,5,4,9,8,2,6,0,7 };

		//System.out.println(isDuplicates(arr));
		
		/*
		 * 	1,5   1,4  1,9  1,8 1,2 1,6 1,4 1,7
		 *  5,4   5,9 5,8  5,2 5,6 . ...
		 *  4,9   4,8 4,2 4,6 4,4 x
		 * 
		 * 
		 */
		
		String[] arr2 =  fizzBuzz(1, 40);
		
		printArr(arr2);
	}

}
