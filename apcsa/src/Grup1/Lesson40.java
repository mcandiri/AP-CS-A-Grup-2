package Grup1;
import java.util.ArrayList;

public class Lesson40 {

	public static void main(String[] args) {
		
		// Object
		
		ArrayList<Integer> numbers = new ArrayList<Integer>();

		numbers.add(30);
		numbers.add(15);
		numbers.add(46);
		numbers.add(18);
		numbers.add(19);
		numbers.add(30);
		numbers.add(51);
		numbers.add(17);
		numbers.add(19);
		
		System.out.println(numbers);
		
		// Wrapper Classes 
		// Integer     	
		// Double 
		// Boolean 
		
		
		
		System.out.println(Integer.MAX_VALUE);
		System.out.println(Integer.MIN_VALUE);

		int max = numbers.get(0);
		
		for(int i=0 ; i < numbers.size() ; i++) {
			if(numbers.get(i) > max) {
				max = numbers.get(i);
			}
		}
		System.out.println(max);
		System.out.println(numbers);

//		for(int i=0 ; i < numbers.size() ; i++) {
//			if(numbers.get(i) % 2 == 0) {
//				numbers.remove(i);
//				i--;
//			}
//		}
		
		for(int i= numbers.size()-1 ; i>=0 ; i--) {
			if(numbers.get(i) % 2 == 0) {
				numbers.remove(i);
			}
		}
		
		
		int i = 0 ; 
		while(i < numbers.size()) {
			if(numbers.get(i) % 2 == 0) {
				numbers.remove(i);
			}
			else {
				i++;
			}
		}
		
		
		
		System.out.println(numbers);
/*
 * 		i:0   15, 46, 18, 19, 30, 51, 17, 19
 *      i:1   15, 18, 19, 30, 51, 17, 19
 *      i:2
 */
	}

}
